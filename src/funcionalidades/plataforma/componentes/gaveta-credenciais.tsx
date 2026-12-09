import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { z } from 'zod';
import {
  getListarProvedoresPlataformaQueryKey,
  useGravarCredenciaisProvedorPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { ProvedorPlataforma } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { EntradaSenha } from '@/compartilhado/ui/entrada-senha';
import { Gaveta } from '@/compartilhado/ui/gaveta';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import {
  corpoCredenciais,
  esquemaCredenciais,
  VALORES_CREDENCIAIS_VAZIOS,
  type ValoresCredenciais,
} from '../esquemas/credenciais';

export interface PropsGavetaCredenciais {
  provedor: ProvedorPlataforma | null;
  aoFechar: () => void;
}

/**
 * Credenciais do provedor, só de escrita (RF12, RNF03, ADR-003): `EntradaSenha` sempre vazia;
 * o valor sai só no corpo do `PUT`; depois da resposta (ou ao fechar) o estado é zerado e a
 * mutação some do cache (`gcTime: 0` + `reset`). A tela mostra só "Credenciais configuradas em".
 */
export function GavetaCredenciais({ provedor, aoFechar }: PropsGavetaCredenciais) {
  const idFormulario = useId();
  const queryClient = useQueryClient();
  const gravar = useGravarCredenciaisProvedorPlataforma({
    mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } },
  });
  const [valores, definirValores] = useState<ValoresCredenciais>(VALORES_CREDENCIAIS_VAZIOS);
  const [validar, definirValidar] = useState(false);
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const [configuradasEm, definirConfiguradasEm] = useState<string | null>(null);

  const validacao = esquemaCredenciais.safeParse(valores);
  const erros = validar && !validacao.success ? z.flattenError(validacao.error).fieldErrors : {};

  function zerar() {
    definirValores(VALORES_CREDENCIAIS_VAZIOS);
    definirValidar(false);
    gravar.reset();
  }

  function fechar() {
    zerar();
    definirErroEnvio(null);
    definirConfiguradasEm(null);
    aoFechar();
  }

  function enviar() {
    definirValidar(true);
    if (provedor === null || !validacao.success) return;
    definirErroEnvio(null);
    gravar.mutate(
      { id: provedor.identificador, data: corpoCredenciais(validacao.data) },
      {
        onSuccess: (resposta) => {
          zerar();
          definirConfiguradasEm(resposta.credenciaisAtualizadasEm);
          void queryClient.invalidateQueries({
            queryKey: getListarProvedoresPlataformaQueryKey(),
          });
        },
        onError: (erro) => {
          zerar();
          definirErroEnvio(erro);
        },
      },
    );
  }

  function mudar(campo: keyof ValoresCredenciais, valor: string) {
    definirValores((atuais) => ({ ...atuais, [campo]: valor }));
  }

  return (
    <Gaveta
      aberto={provedor !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) fechar();
      }}
      titulo={`Credenciais de ${provedor?.nome ?? ''}`}
      descricao="Por segurança, as credenciais gravadas nunca são exibidas. Envie novas para substituir."
      rodape={
        <Botao type="submit" form={idFormulario} variante="primario" carregando={gravar.isPending}>
          Salvar credenciais
        </Botao>
      }
    >
      <form
        id={idFormulario}
        noValidate
        autoComplete="off"
        className="flex flex-col gap-4"
        onSubmit={(evento) => {
          evento.preventDefault();
          enviar();
        }}
      >
        {configuradasEm !== null && (
          <Aviso tom="sucesso">
            Credenciais configuradas em {formatarDataHora(configuradasEm)}.
          </Aviso>
        )}
        <AvisoErroApi erro={erroEnvio} focar={erroEnvio !== null} />
        <CampoFormulario rotulo="Credencial" erro={erros.credencial?.[0]} obrigatorio>
          <EntradaSenha
            autoComplete="off"
            value={valores.credencial}
            onChange={(evento) => {
              mudar('credencial', evento.target.value);
            }}
          />
        </CampoFormulario>
        <CampoFormulario
          rotulo="Segredo do webhook"
          dica="Opcional. Só para provedores que avisam por webhook."
          erro={erros.segredoWebhook?.[0]}
        >
          <EntradaSenha
            autoComplete="off"
            value={valores.segredoWebhook}
            onChange={(evento) => {
              mudar('segredoWebhook', evento.target.value);
            }}
          />
        </CampoFormulario>
      </form>
    </Gaveta>
  );
}
