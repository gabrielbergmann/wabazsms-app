import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import {
  getListarBmsMetaQueryKey,
  getListarWabasMetaQueryKey,
  useConectarBmMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import type { ConectarBmEntrada, ConfiguracaoMeta } from '@/compartilhado/api/gerado/modelos';
import { invalidarRecurso } from '@/compartilhado/api/sse';
import { exibirToast } from '@/compartilhado/ui/toast';
import { carregarSdkFacebook, type OpcoesLoginFacebook } from './sdk-facebook';

export const MENSAGEM_CONECTADA = 'Conta Meta conectada.';
export const MENSAGEM_NAO_CONCLUIDA = 'Conexão com a Meta não concluída. Tente de novo.';
export const MENSAGEM_SDK_BLOQUEADO =
  'Não foi possível abrir a janela da Meta. Libere connect.facebook.net no navegador e tente de novo.';

/** Únicas origens aceitas no `postMessage` do Cadastro Incorporado (RF04, ADR-003). */
export const ORIGENS_META: readonly string[] = [
  'https://www.facebook.com',
  'https://web.facebook.com',
];

const idMeta = z.string().regex(/^\d{1,32}$/);

const esquemaMensagem = z.object({
  type: z.literal('WA_EMBEDDED_SIGNUP'),
  event: z.string(),
  data: z.unknown().optional(),
});

const esquemaFinish = z.object({
  business_id: idMeta,
  waba_id: idMeta,
  phone_number_id: idMeta.optional(),
});

/** Identificadores do `FINISH`, só em memória (RF08). */
export type IdsCadastro = Omit<ConectarBmEntrada, 'codigo'>;

/** O que uma mensagem aceita pede: guardar os ids do `FINISH` ou descartar o que houver. */
export type LeituraMensagem = { tipo: 'concluido'; ids: IdsCadastro } | { tipo: 'descartar' };

function lerJson(dado: unknown): unknown {
  if (typeof dado !== 'string') return dado;
  try {
    return JSON.parse(dado) as unknown;
  } catch {
    // Mensagem de outro script da página (não JSON): não é do Cadastro Incorporado.
    return undefined;
  }
}

/**
 * Ouvinte do Cadastro Incorporado (RF04): só origens da Meta e `type` `WA_EMBEDDED_SIGNUP`;
 * `FINISH` com os ids guarda; `CANCEL` e `ERROR` descartam; o resto é ignorado (`null`).
 */
export function lerMensagemCadastro(
  evento: Pick<MessageEvent, 'origin' | 'data'>,
): LeituraMensagem | null {
  if (!ORIGENS_META.includes(evento.origin)) return null;
  const mensagem = esquemaMensagem.safeParse(lerJson(evento.data));
  if (!mensagem.success) return null;
  const { event, data } = mensagem.data;
  if (event === 'CANCEL' || event === 'ERROR') return { tipo: 'descartar' };
  if (event !== 'FINISH') return null;
  const ids = esquemaFinish.safeParse(data);
  if (!ids.success) return { tipo: 'descartar' };
  return {
    tipo: 'concluido',
    ids: {
      metaBmId: ids.data.business_id,
      metaWabaId: ids.data.waba_id,
      ...(ids.data.phone_number_id !== undefined && {
        metaNumeroTelefoneId: ids.data.phone_number_id,
      }),
    },
  };
}

/** Opções de `FB.login` do Cadastro Incorporado (RF05). */
export function opcoesLogin(
  configuracao: Pick<ConfiguracaoMeta, 'embeddedSignupVersao'> & { configId: string },
): OpcoesLoginFacebook {
  return {
    config_id: configuracao.configId,
    response_type: 'code',
    override_default_response_type: true,
    extras: {
      setup: {},
      ...(configuracao.embeddedSignupVersao !== null && {
        version: configuracao.embeddedSignupVersao,
      }),
    },
  };
}

type Etapa = 'ocioso' | 'abrindo' | 'enviando';

/** Dados públicos que o SDK precisa; `null` com a integração desativada ou incompleta (RF01). */
export function sdkConfiguravel(configuracao: ConfiguracaoMeta | undefined) {
  if (configuracao?.habilitado !== true) return null;
  const { appId, configId, graphVersao, embeddedSignupVersao } = configuracao;
  if (appId === null || configId === null || graphVersao === null) return null;
  return { appId, configId, graphVersao, embeddedSignupVersao };
}

/**
 * Conectar ou reautorizar uma BM (RF03 a RF08, ADR-002 e ADR-003): carrega o SDK no clique,
 * registra o ouvinte antes de abrir a janela, chama `POST /v1/meta/conexoes` só com código e
 * `FINISH` e remove o ouvinte em toda saída. Código e ids vivem só neste fluxo: a mutação não
 * fica no cache (`gcTime: 0` e `reset()`), nada vai para URL, armazenamento ou console.
 */
export function useCadastroIncorporado(configuracao: ConfiguracaoMeta | undefined) {
  const queryClient = useQueryClient();
  const [etapa, definirEtapa] = useState<Etapa>('ocioso');
  const [erroApi, definirErroApi] = useState<unknown>(null);
  const [sdkBloqueado, definirSdkBloqueado] = useState(false);
  const removerOuvinte = useRef<(() => void) | null>(null);
  const conexao = useConectarBmMeta({ mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } } });

  // Saiu da tela com a janela aberta: o ouvinte não sobrevive.
  useEffect(
    () => () => {
      removerOuvinte.current?.();
    },
    [],
  );

  const disponivel = sdkConfiguravel(configuracao) !== null;

  async function enviar(entrada: ConectarBmEntrada) {
    definirEtapa('enviando');
    try {
      await conexao.mutateAsync({ data: entrada });
      exibirToast({ tom: 'sucesso', titulo: MENSAGEM_CONECTADA });
      void invalidarRecurso(queryClient, getListarBmsMetaQueryKey()[0]);
      void invalidarRecurso(queryClient, getListarWabasMetaQueryKey()[0]);
    } catch (erro) {
      definirErroApi(erro);
    } finally {
      conexao.reset();
      definirEtapa('ocioso');
    }
  }

  async function iniciar() {
    const dados = sdkConfiguravel(configuracao);
    if (dados === null || etapa !== 'ocioso') return;
    definirErroApi(null);
    definirSdkBloqueado(false);
    definirEtapa('abrindo');
    let sdk;
    try {
      sdk = await carregarSdkFacebook(dados);
    } catch {
      // Bloqueador de rastreio ou rede: o aviso da tela diz o que liberar.
      definirSdkBloqueado(true);
      definirEtapa('ocioso');
      return;
    }

    removerOuvinte.current?.();
    let ids: IdsCadastro | null = null;
    const ouvinte = (evento: MessageEvent) => {
      const leitura = lerMensagemCadastro(evento);
      if (leitura !== null) ids = leitura.tipo === 'concluido' ? leitura.ids : null;
    };
    const remover = () => {
      window.removeEventListener('message', ouvinte);
      if (removerOuvinte.current === remover) removerOuvinte.current = null;
    };
    window.addEventListener('message', ouvinte);
    removerOuvinte.current = remover;

    sdk.login((resposta) => {
      const codigo = resposta.authResponse?.code ?? null;
      const finais: IdsCadastro | null = ids;
      ids = null;
      remover();
      if (codigo === null || codigo === '' || finais === null) {
        definirEtapa('ocioso');
        exibirToast({ tom: 'erro', titulo: MENSAGEM_NAO_CONCLUIDA });
        return;
      }
      void enviar({ codigo, ...finais });
    }, opcoesLogin(dados));
  }

  return {
    /** A integração está habilitada e a configuração tem o que o SDK precisa. */
    disponivel,
    iniciar: () => {
      void iniciar();
    },
    /** Do clique até a resposta da API (`Botao` em carregamento). */
    ocupado: etapa !== 'ocioso',
    /** Erro do `POST /v1/meta/conexoes` (RF07), mostrado num `Aviso` com o rastreio. */
    erroApi,
    /** O SDK não carregou (bloqueador ou rede). */
    sdkBloqueado,
  };
}
