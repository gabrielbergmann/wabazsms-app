import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getObterWebhookQueryKey,
  useAtualizarWebhook,
  useCriarWebhook,
} from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import type { Webhook } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Caixa } from '@/compartilhado/ui/caixa';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Modal } from '@/compartilhado/ui/modal';
import { exibirToast } from '@/compartilhado/ui/toast';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { EVENTOS_WEBHOOK, eventoWebhook } from '../dominio/integracoes';
import {
  CAMPOS_WEBHOOK,
  corpoEdicaoWebhook,
  corpoNovoWebhook,
  esquemaWebhook,
  mensagensWebhook,
  VALORES_INICIAIS_WEBHOOK,
  valoresDoWebhook,
  type ValoresWebhook,
} from '../esquemas/esquema-webhook';
import { useAtualizarIntegracoes } from '../hooks/use-atualizar-integracoes';
import { DialogoSegredoUnico } from './dialogo-segredo-unico';

export const MENSAGEM_WEBHOOK_ATUALIZADO = 'Webhook atualizado.';
export const AVISO_SEGREDO_WEBHOOK =
  'Guarde o segredo no seu sistema para conferir a assinatura de cada entrega.';

export interface PropsDialogoWebhook {
  aberto: boolean;
  aoFechar: () => void;
  /** Webhook a editar; sem ele, o diálogo cadastra um novo. */
  webhook?: Webhook;
}

/**
 * "Novo webhook" (RF28) e "Editar webhook" (RF32), com os erros do RF29. No cadastro, o
 * `segredo` vive só no estado da mutação (`gcTime: 0`) e some com `reset()` ao fechar
 * (ADR-005); na edição, o `PATCH` leva só o que mudou.
 */
export function DialogoWebhook({ aberto, aoFechar, webhook }: PropsDialogoWebhook) {
  const idFormulario = useId();
  const queryClient = useQueryClient();
  const atualizar = useAtualizarIntegracoes();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const valoresIniciais =
    webhook === undefined ? VALORES_INICIAIS_WEBHOOK : valoresDoWebhook(webhook);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ValoresWebhook>({
    resolver: zodResolver(esquemaWebhook, mensagensWebhook),
    mode: 'onTouched',
    values: valoresIniciais,
  });
  const criar = useCriarWebhook({ mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } } });
  const editar = useAtualizarWebhook({ mutation: { meta: { erroTratadoNaTela: true } } });
  const enviando = criar.isPending || editar.isPending;
  const criado = criar.data;

  function limparFormulario() {
    reset(valoresIniciais);
    definirErroEnvio(null);
  }

  function cancelar() {
    limparFormulario();
    criar.reset();
    editar.reset();
    aoFechar();
  }

  function fecharSegredo() {
    criar.reset();
    aoFechar();
    void atualizar.webhooks();
  }

  function tratarErro(erro: unknown) {
    if (erro instanceof ErroApi && erro.codigo === 'WEBHOOK_URL_NAO_PERMITIDA') {
      setError('url', { type: 'api', message: erro.detail }, { shouldFocus: true });
      return;
    }
    if (aplicarErrosDosCampos(erro, setError, CAMPOS_WEBHOOK)) return;
    definirErroEnvio(erro);
  }

  const enviar = handleSubmit((valores) => {
    definirErroEnvio(null);
    if (webhook === undefined) {
      criar.mutate(
        { data: corpoNovoWebhook(valores) },
        { onSuccess: limparFormulario, onError: tratarErro },
      );
      return;
    }
    const corpo = corpoEdicaoWebhook(webhook, valores);
    if (Object.keys(corpo).length === 0) {
      cancelar();
      return;
    }
    editar.mutate(
      { id: webhook.id, data: corpo },
      {
        onSuccess: (salvo) => {
          queryClient.setQueryData(getObterWebhookQueryKey(webhook.id), salvo);
          cancelar();
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_WEBHOOK_ATUALIZADO });
          void atualizar.webhooks();
        },
        onError: tratarErro,
      },
    );
  });

  return (
    <>
      <Modal
        aberto={aberto && criado === undefined}
        aoMudarAberto={(proximo) => {
          if (!proximo) cancelar();
        }}
        titulo={webhook === undefined ? 'Novo webhook' : 'Editar webhook'}
        descricao="Os eventos escolhidos chegam por POST na URL, com assinatura."
        bloquearFechamento={enviando}
        tamanho="lg"
        rodape={
          <>
            <Botao disabled={enviando} onClick={cancelar}>
              Cancelar
            </Botao>
            <Botao type="submit" form={idFormulario} variante="primario" carregando={enviando}>
              {webhook === undefined ? 'Cadastrar webhook' : 'Salvar alterações'}
            </Botao>
          </>
        }
      >
        <form
          id={idFormulario}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(evento) => {
            void enviar(evento);
          }}
        >
          <AvisoErroApi erro={erroEnvio} focar={erroEnvio instanceof ErroApi} />
          <CampoFormulario
            rotulo="URL"
            dica="Endereço https público do seu sistema."
            erro={errors.url?.message}
            obrigatorio
          >
            <Entrada
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://seu-sistema.com.br/webhooks/wabazsms"
              {...register('url')}
            />
          </CampoFormulario>
          <CampoFormulario rotulo="Descrição" erro={errors.descricao?.message}>
            <Entrada autoComplete="off" placeholder="Sistema WABAZ" {...register('descricao')} />
          </CampoFormulario>
          <Controller
            control={control}
            name="eventos"
            render={({ field }) => (
              <GrupoEscolha legenda="Eventos">
                {EVENTOS_WEBHOOK.map((evento) => (
                  <Caixa
                    key={evento}
                    marcado={field.value.includes(evento)}
                    aoMudar={(marcado) => {
                      field.onChange(
                        marcado
                          ? EVENTOS_WEBHOOK.filter(
                              (item) => item === evento || field.value.includes(item),
                            )
                          : field.value.filter((item) => item !== evento),
                      );
                    }}
                    rotulo={eventoWebhook[evento]}
                    descricao={<span className="mono">{evento}</span>}
                    disabled={enviando}
                  />
                ))}
              </GrupoEscolha>
            )}
          />
          {errors.eventos?.message !== undefined && (
            <p className="text-[12.5px] text-perigo-texto">{errors.eventos.message}</p>
          )}
        </form>
      </Modal>
      <DialogoSegredoUnico
        segredo={criado?.segredo}
        titulo="Webhook cadastrado"
        descricao={criado?.url}
        rotulo="Segredo de assinatura"
        rotuloCopiar="Copiar segredo"
        aviso={AVISO_SEGREDO_WEBHOOK}
        aoFechar={fecharSegredo}
      />
    </>
  );
}
