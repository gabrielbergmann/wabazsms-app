import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useCriarConvite } from '@/compartilhado/api/gerado/hooks/convites/convites';
import { descricaoPerfil, PERFIS_ORGANIZACAO, rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { Escolha, GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Modal } from '@/compartilhado/ui/modal';
import { exibirToast } from '@/compartilhado/ui/toast';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { erroDoEmailConvite } from '../dominio/erros-equipe';
import { esquemaConvite, mensagensConvite, type ValoresConvite } from '../esquemas/esquema-convite';
import { useAtualizarEquipe } from '../hooks/use-atualizar-equipe';

export const MENSAGEM_CONVITE_ENVIADO = 'Convite enviado.';
const CAMPOS_CONVITE = ['email', 'perfil'] as const;
const VALORES_INICIAIS: ValoresConvite = { email: '', perfil: 'OPERADOR' };

export interface PropsDialogoConvidar {
  aberto: boolean;
  aoFechar: () => void;
  /** Leva à aba Convites depois do envio. */
  aoEnviar?: () => void;
}

/** "Convidar usuário" (RF17, RF18): e-mail e perfil, com o perfil Operador já marcado. */
export function DialogoConvidar({ aberto, aoFechar, aoEnviar }: PropsDialogoConvidar) {
  const idFormulario = useId();
  const atualizar = useAtualizarEquipe();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ValoresConvite>({
    resolver: zodResolver(esquemaConvite, mensagensConvite),
    mode: 'onTouched',
    defaultValues: VALORES_INICIAIS,
  });
  const criar = useCriarConvite({ mutation: { meta: { erroTratadoNaTela: true } } });

  function fechar() {
    reset(VALORES_INICIAIS);
    definirErroEnvio(null);
    criar.reset();
    aoFechar();
  }

  const enviar = handleSubmit((valores) => {
    definirErroEnvio(null);
    criar.mutate(
      { data: valores },
      {
        onSuccess: () => {
          fechar();
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_CONVITE_ENVIADO });
          void atualizar.convites();
          aoEnviar?.();
        },
        onError: (erro) => {
          if (erroDoEmailConvite(erro)) {
            setError('email', { message: erro.detail }, { shouldFocus: true });
            return;
          }
          if (aplicarErrosDosCampos(erro, setError, CAMPOS_CONVITE)) return;
          definirErroEnvio(erro);
        },
      },
    );
  });

  return (
    <Modal
      aberto={aberto}
      aoMudarAberto={(aberto) => {
        if (!aberto) fechar();
      }}
      titulo="Convidar usuário"
      descricao="Enviaremos um convite por e-mail com acesso à organização."
      bloquearFechamento={criar.isPending}
      rodape={
        <>
          <Botao disabled={criar.isPending} onClick={fechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form={idFormulario} variante="primario" carregando={criar.isPending}>
            Enviar convite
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
        <CampoFormulario rotulo="E-mail" erro={errors.email?.message} obrigatorio>
          <Entrada
            type="email"
            autoComplete="off"
            placeholder="nome@empresa.com.br"
            {...register('email')}
          />
        </CampoFormulario>
        <Controller
          control={control}
          name="perfil"
          render={({ field }) => (
            <GrupoEscolha legenda="Perfil de acesso">
              {PERFIS_ORGANIZACAO.map((opcao) => (
                <Escolha
                  key={opcao}
                  nome={`${idFormulario}-perfil`}
                  valor={opcao}
                  selecionada={field.value === opcao}
                  aoSelecionar={() => {
                    field.onChange(opcao);
                  }}
                  titulo={rotuloPerfil[opcao]}
                  descricao={descricaoPerfil[opcao]}
                  desabilitada={criar.isPending}
                />
              ))}
            </GrupoEscolha>
          )}
        />
        {errors.perfil?.message !== undefined && (
          <p className="text-[12.5px] text-perigo-texto">{errors.perfil.message}</p>
        )}
      </form>
    </Modal>
  );
}
