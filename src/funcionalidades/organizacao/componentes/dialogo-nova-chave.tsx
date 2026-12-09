import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useCriarChaveApi } from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Caixa } from '@/compartilhado/ui/caixa';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Modal } from '@/compartilhado/ui/modal';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { ESCOPOS_CHAVE_API, escopoChaveApi } from '../dominio/integracoes';
import {
  corpoChaveApi,
  esquemaChaveApi,
  mensagensChaveApi,
  VALORES_INICIAIS_CHAVE_API,
  type ValoresChaveApi,
} from '../esquemas/esquema-chave-api';
import { useAtualizarIntegracoes } from '../hooks/use-atualizar-integracoes';
import { DialogoSegredoUnico } from './dialogo-segredo-unico';

const CAMPOS_CHAVE = ['nome', 'escopos'] as const;

export interface PropsDialogoNovaChave {
  aberto: boolean;
  aoFechar: () => void;
}

/**
 * "Nova chave de API" (RF22, RF23, RF25). A chave criada vive só no estado da mutação
 * (`gcTime: 0`): o `DialogoSegredoUnico` lê `data` e, ao fechar, `reset()` a descarta antes de
 * invalidar a lista (ADR-005).
 */
export function DialogoNovaChave({ aberto, aoFechar }: PropsDialogoNovaChave) {
  const idFormulario = useId();
  const atualizar = useAtualizarIntegracoes();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ValoresChaveApi>({
    resolver: zodResolver(esquemaChaveApi, mensagensChaveApi),
    mode: 'onTouched',
    defaultValues: VALORES_INICIAIS_CHAVE_API,
  });
  const criar = useCriarChaveApi({
    mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } },
  });
  const criada = criar.data;

  function limparFormulario() {
    reset(VALORES_INICIAIS_CHAVE_API);
    definirErroEnvio(null);
  }

  function cancelar() {
    limparFormulario();
    criar.reset();
    aoFechar();
  }

  function fecharChaveCriada() {
    criar.reset();
    aoFechar();
    void atualizar.chaves();
  }

  const enviar = handleSubmit((valores) => {
    definirErroEnvio(null);
    criar.mutate(
      { data: corpoChaveApi(valores) },
      {
        onSuccess: limparFormulario,
        onError: (erro) => {
          if (erro instanceof ErroApi && erro.codigo === 'API_IPS_INVALIDOS') {
            setError('ips', { type: 'api', message: erro.detail }, { shouldFocus: true });
            return;
          }
          if (aplicarErrosDosCampos(erro, setError, CAMPOS_CHAVE)) return;
          definirErroEnvio(erro);
        },
      },
    );
  });

  return (
    <>
      <Modal
        aberto={aberto && criada === undefined}
        aoMudarAberto={(proximo) => {
          if (!proximo) cancelar();
        }}
        titulo="Nova chave de API"
        descricao="A chave age em seu nome, com os escopos escolhidos."
        bloquearFechamento={criar.isPending}
        tamanho="lg"
        rodape={
          <>
            <Botao disabled={criar.isPending} onClick={cancelar}>
              Cancelar
            </Botao>
            <Botao
              type="submit"
              form={idFormulario}
              variante="primario"
              carregando={criar.isPending}
            >
              Criar chave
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
          <CampoFormulario rotulo="Nome" erro={errors.nome?.message} obrigatorio>
            <Entrada autoComplete="off" placeholder="Integração WABAZ" {...register('nome')} />
          </CampoFormulario>
          <Controller
            control={control}
            name="escopos"
            render={({ field }) => (
              <GrupoEscolha legenda="Escopos">
                {ESCOPOS_CHAVE_API.map((escopo) => (
                  <Caixa
                    key={escopo}
                    marcado={field.value.includes(escopo)}
                    aoMudar={(marcado) => {
                      field.onChange(
                        marcado
                          ? ESCOPOS_CHAVE_API.filter(
                              (item) => item === escopo || field.value.includes(item),
                            )
                          : field.value.filter((item) => item !== escopo),
                      );
                    }}
                    rotulo={escopoChaveApi[escopo]}
                    disabled={criar.isPending}
                  />
                ))}
              </GrupoEscolha>
            )}
          />
          {errors.escopos?.message !== undefined && (
            <p className="text-[12.5px] text-perigo-texto">{errors.escopos.message}</p>
          )}
          <CampoFormulario
            rotulo="IPs permitidos"
            dica="Um IP ou faixa CIDR por linha, como 203.0.113.10 ou 198.51.100.0/24. Em branco, a chave aceita qualquer IP."
            erro={errors.ips?.message}
          >
            <AreaTexto rows={4} spellCheck={false} className="font-mono" {...register('ips')} />
          </CampoFormulario>
        </form>
      </Modal>
      <DialogoSegredoUnico
        segredo={criada?.chave}
        titulo="Chave de API criada"
        descricao={criada === undefined ? undefined : `${criada.nome} (${criada.prefixo})`}
        rotulo="Chave de API"
        rotuloCopiar="Copiar chave"
        aviso={criada?.aviso}
        aoFechar={fecharChaveCriada}
      />
    </>
  );
}
