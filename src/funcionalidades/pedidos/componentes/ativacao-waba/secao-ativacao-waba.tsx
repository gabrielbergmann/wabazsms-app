import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  useListarBmsMeta,
  useListarWabasMeta,
  useObterConfiguracaoMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import {
  criarPedidoBodyAtivacaoWabaNomeExibicaoMax,
  criarPedidoBodyAtivacaoWabaNomeExibicaoMin,
  criarPedidoBodyAtivacaoWabaNomeExibicaoRegExp,
} from '@/compartilhado/api/gerado/zod/pedidos/pedidos.zod';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { AvisoSemEnvio } from '@/compartilhado/ui/aviso-sem-envio';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Entrada } from '@/compartilhado/ui/entrada';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { Interruptor } from '@/compartilhado/ui/interruptor';
import { Selecao } from '@/compartilhado/ui/selecao';
import type { AtivacaoWabaCompra } from '../../esquemas/esquema-compra';
import type { PropsSecaoAtivacaoWaba } from '../../paginas/pagina-comprar-numero';
import { CODIGO_NOME_EXIBICAO_INVALIDO, CODIGOS_ERRO_ATIVACAO_WABA } from './erros-ativacao';

export const ROTULO_INTERRUPTOR = 'Ativar o número numa WABA';
export const TEXTO_SEM_WABA = 'Nenhuma WABA disponível para ativação.';
export const TEXTO_RISCO_SEM_ENVIO =
  'Você pode comprar mesmo assim. Se a Meta recusar o número, a ativação falha e o pedido continua.';
export const ERRO_ESCOLHER_WABA = 'Escolha a WABA que vai receber o número.';
export const ERRO_TAMANHO_NOME = `Use de ${String(criarPedidoBodyAtivacaoWabaNomeExibicaoMin)} a ${String(criarPedidoBodyAtivacaoWabaNomeExibicaoMax)} caracteres.`;
export const ERRO_LINHA_NOME = 'Use uma única linha, sem quebra.';

/** Ativação ligada, mas ainda sem WABA nem nome: deixa a compra inválida até preencher. */
const ATIVACAO_VAZIA: AtivacaoWabaCompra = { wabaId: '', nomeExibicao: '' };

/** Erro do nome de exibição pelos limites do contrato (RF17). */
export function erroNomeExibicao(nome: string): string | undefined {
  if (
    nome.length < criarPedidoBodyAtivacaoWabaNomeExibicaoMin ||
    nome.length > criarPedidoBodyAtivacaoWabaNomeExibicaoMax
  ) {
    return ERRO_TAMANHO_NOME;
  }
  return criarPedidoBodyAtivacaoWabaNomeExibicaoRegExp.test(nome) ? undefined : ERRO_LINHA_NOME;
}

function erroDaCompra(erro: unknown): ErroApi | null {
  return erro instanceof ErroApi && CODIGOS_ERRO_ATIVACAO_WABA.has(erro.codigo) ? erro : null;
}

interface PropsCampos {
  valor: AtivacaoWabaCompra;
  aoMudar: (valor: AtivacaoWabaCompra) => void;
  erro: ErroApi | null;
}

/** WABA e nome de exibição, montados só com o `Interruptor` ligado (RF17). */
function CamposAtivacao({ valor, aoMudar, erro }: PropsCampos) {
  const [tocados, definirTocados] = useState({ waba: false, nome: false });
  const opcoes = { query: { meta: { erroTratadoNaTela: true } } };
  const wabas = useListarWabasMeta({ disponivelParaAtivacao: 'true' }, opcoes);
  const bms = useListarBmsMeta(opcoes);
  const disponiveis = wabas.data?.itens;

  // A WABA escolhida saiu da lista (ficou indisponível depois de recarregar): vale como vazia.
  const wabaSumiu =
    disponiveis !== undefined &&
    valor.wabaId !== '' &&
    !disponiveis.some((waba) => waba.id === valor.wabaId);
  useEffect(() => {
    if (wabaSumiu) aoMudar({ ...valor, wabaId: '' });
  }, [wabaSumiu, valor, aoMudar]);

  if (wabas.isPending) return <Esqueleto linhas={2} rotulo="Carregando as WABAs" />;
  if (disponiveis === undefined) return <AvisoErroApi erro={wabas.error} />;

  const avisoCompra =
    erro !== null && erro.codigo !== CODIGO_NOME_EXIBICAO_INVALIDO ? (
      <Aviso tom="erro" codigoRastreio={erro.rastreio}>
        {erro.detail}
      </Aviso>
    ) : null;

  if (disponiveis.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {avisoCompra}
        <Aviso
          tom="alerta"
          acao={
            <Link to="/integracoes/contas-meta" className={classesBotao({ tamanho: 'sm' })}>
              Ver contas Meta
            </Link>
          }
        >
          {TEXTO_SEM_WABA}
        </Aviso>
      </div>
    );
  }

  const escolhida = disponiveis.find((waba) => waba.id === valor.wabaId);
  const nomeBm = new Map((bms.data?.itens ?? []).map((bm) => [bm.id, bm.nome ?? bm.metaBmId]));
  const erroWaba = tocados.waba && valor.wabaId === '' ? ERRO_ESCOLHER_WABA : undefined;
  const erroNomeLocal = tocados.nome ? erroNomeExibicao(valor.nomeExibicao) : undefined;
  const erroNome =
    erroNomeLocal ?? (erro?.codigo === CODIGO_NOME_EXIBICAO_INVALIDO ? erro.detail : undefined);

  return (
    <div className="flex flex-col gap-4">
      {avisoCompra}
      <CampoFormulario rotulo="WABA" erro={erroWaba} obrigatorio>
        <Selecao
          textoVazio="Selecione a WABA"
          opcoes={disponiveis.map((waba) => {
            const bm = nomeBm.get(waba.bmId);
            const nome = waba.nome ?? `WABA ${waba.metaWabaId}`;
            return { valor: waba.id, rotulo: bm === undefined ? nome : `${nome} · ${bm}` };
          })}
          value={wabaSumiu ? '' : valor.wabaId}
          onChange={(evento) => {
            aoMudar({ ...valor, wabaId: evento.target.value });
          }}
          onBlur={() => {
            definirTocados((atual) => ({ ...atual, waba: true }));
          }}
        />
      </CampoFormulario>
      {escolhida !== undefined && (
        <AvisoSemEnvio waba={escolhida}>
          <p className="mt-1.5">{TEXTO_RISCO_SEM_ENVIO}</p>
        </AvisoSemEnvio>
      )}
      <CampoFormulario
        rotulo="Nome de exibição"
        dica="Nome que aparece no WhatsApp, como o nome da empresa."
        erro={erroNome}
        obrigatorio
      >
        <Entrada
          value={valor.nomeExibicao}
          maxLength={criarPedidoBodyAtivacaoWabaNomeExibicaoMax}
          autoComplete="organization"
          onChange={(evento) => {
            aoMudar({ ...valor, nomeExibicao: evento.target.value });
          }}
          onBlur={() => {
            definirTocados((atual) => ({ ...atual, nome: true }));
          }}
        />
      </CampoFormulario>
    </div>
  );
}

/**
 * Cartão "Ativar numa WABA" de `/pedidos/novo` (RF16 a RF19), encaixado na página da 003 pela
 * prop `SecaoAtivacaoWaba`. Só aparece com `meta:ler` e a integração habilitada; desligado,
 * `ativacaoWaba` fica nulo e não vai no corpo da compra.
 */
export function SecaoAtivacaoWaba({ valor, aoMudar, erro }: PropsSecaoAtivacaoWaba) {
  const { podeNaApi } = usePermissao();
  const podeLer = podeNaApi('meta:ler');
  const configuracao = useObterConfiguracaoMeta({
    query: { enabled: podeLer, meta: { erroTratadoNaTela: true } },
  });
  if (!podeLer || configuracao.data?.habilitado !== true) return null;

  return (
    <Cartao titulo="Ativar numa WABA">
      <div className="flex flex-col gap-4">
        <Interruptor
          rotulo={ROTULO_INTERRUPTOR}
          descricao="O número comprado é adicionado e registrado na WABA escolhida, com o nome de exibição informado."
          marcado={valor !== null}
          aoMudar={(ligado) => {
            aoMudar(ligado ? ATIVACAO_VAZIA : null);
          }}
        />
        {valor !== null && (
          <CamposAtivacao valor={valor} aoMudar={aoMudar} erro={erroDaCompra(erro)} />
        )}
      </div>
    </Cartao>
  );
}
