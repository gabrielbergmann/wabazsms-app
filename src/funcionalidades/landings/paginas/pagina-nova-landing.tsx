import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getListarLandingsQueryKey,
  getObterLandingQueryKey,
  useCriarLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Entrada } from '@/compartilhado/ui/entrada';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { CampoSlug } from '../componentes/campo-slug';
import { ETAPA_INICIAL } from '../dominio/etapas-landing';
import { CODIGOS_ERRO_SLUG } from '../dominio/regras-landing';
import {
  CAMPOS_NOVA_LANDING,
  corpoNovaLanding,
  esquemaNovaLanding,
  mensagensNovaLanding,
  VALORES_INICIAIS_NOVA_LANDING,
  type ValoresNovaLanding,
} from '../esquemas/esquema-nova-landing';
import { caminhoDaEtapa } from '../hooks/use-etapas-landing';

/**
 * `/landings/nova` (RF06 a RF08): nome e slug opcional; com sucesso, abre a edição na
 * primeira etapa. Recusas do slug vão para o campo; as demais (limite da organização,
 * conta sem confirmação), para um aviso, sem perder o que foi digitado.
 */
export function PaginaNovaLanding() {
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ValoresNovaLanding>({
    resolver: zodResolver(esquemaNovaLanding, mensagensNovaLanding),
    mode: 'onTouched',
    defaultValues: VALORES_INICIAIS_NOVA_LANDING,
  });
  const criar = useCriarLanding({ mutation: { meta: { erroTratadoNaTela: true } } });

  const enviar = handleSubmit((valores) => {
    definirErroEnvio(null);
    criar.mutate(
      { data: corpoNovaLanding(valores) },
      {
        onSuccess: (landing) => {
          queryClient.setQueryData(getObterLandingQueryKey(landing.id), landing);
          void queryClient.invalidateQueries({ queryKey: getListarLandingsQueryKey() });
          void navegar(caminhoDaEtapa(landing.id, ETAPA_INICIAL));
        },
        onError: (erro) => {
          if (erro instanceof ErroApi && CODIGOS_ERRO_SLUG.includes(erro.codigo)) {
            setError('slug', { message: erro.detail }, { shouldFocus: true });
            return;
          }
          if (aplicarErrosDosCampos(erro, setError, CAMPOS_NOVA_LANDING)) return;
          definirErroEnvio(erro);
        },
      },
    );
  });

  return (
    <>
      <CabecalhoPagina
        titulo="Nova landing page"
        descricao="Dê um nome à página. Os dados da empresa você preenche nas próximas etapas."
      />
      <Cartao className="max-w-[640px]">
        <form
          noValidate
          aria-label="Nova landing page"
          onSubmit={(evento) => {
            void enviar(evento);
          }}
        >
          <fieldset disabled={criar.isPending} className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">Nova landing page</legend>
            <div className="flex flex-col gap-4">
              <AvisoErroApi erro={erroEnvio} focar />
              <CampoFormulario
                rotulo="Nome da página"
                dica="Só para você identificar a página na lista."
                erro={errors.nome?.message}
                obrigatorio
              >
                <Entrada autoComplete="off" {...register('nome')} />
              </CampoFormulario>
              <Controller
                control={control}
                name="slug"
                render={({ field }) => (
                  <CampoSlug
                    nome={field.name}
                    ref={field.ref}
                    valor={field.value}
                    aoMudar={field.onChange}
                    aoSair={field.onBlur}
                    erro={errors.slug?.message}
                  />
                )}
              />
              <div className="flex justify-end gap-2">
                <Link to="/landings" className={classesBotao({ variante: 'secundario' })}>
                  Cancelar
                </Link>
                <Botao type="submit" variante="primario" carregando={criar.isPending}>
                  Criar e continuar
                </Botao>
              </div>
            </div>
          </fieldset>
        </form>
      </Cartao>
    </>
  );
}
