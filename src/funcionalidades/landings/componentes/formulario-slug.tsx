import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useImperativeHandle, useState, type Ref } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getListarLandingsQueryKey,
  getObterLandingQueryKey,
  useAtualizarLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { Landing } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { exibirToast } from '@/compartilhado/ui/toast';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { CODIGOS_ERRO_SLUG } from '../dominio/regras-landing';
import {
  esquemaEdicaoSlug,
  mensagensEdicaoSlug,
  type ValoresEdicaoSlug,
} from '../esquemas/esquema-nova-landing';
import type { AcoesEtapa } from '../hooks/use-formulario-secao';
import { CampoSlug } from './campo-slug';

const RESET_MANUAL = { keepDirtyValues: false, keepFieldsRef: true } as const;
const CAMPOS_SLUG = ['slug'] as const;

export const MENSAGEM_ENDERECO_SALVO = 'Endereço salvo';

export interface PropsFormularioSlug {
  landing: Landing;
  informarSujo: (sujo: boolean) => void;
  ref?: Ref<AcoesEtapa> | undefined;
}

/**
 * Endereço na etapa de publicação (RF12): editável com verificação enquanto `slugEditavel`;
 * depois da primeira publicação, só leitura.
 */
export function FormularioSlug({ landing, informarSujo, ref }: PropsFormularioSlug) {
  const queryClient = useQueryClient();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const valores = { slug: landing.slug ?? '' };
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<ValoresEdicaoSlug>({
    resolver: zodResolver(esquemaEdicaoSlug, mensagensEdicaoSlug),
    mode: 'onTouched',
    values: valores,
    resetOptions: { keepDirtyValues: true },
  });
  const atualizar = useAtualizarLanding({ mutation: { meta: { erroTratadoNaTela: true } } });

  useEffect(() => {
    informarSujo(isDirty);
    return () => {
      informarSujo(false);
    };
  }, [isDirty, informarSujo]);

  async function salvar(): Promise<boolean> {
    let salvou = false;
    await handleSubmit(async ({ slug }) => {
      definirErroEnvio(null);
      try {
        const atualizada = await atualizar.mutateAsync({ id: landing.id, data: { slug } });
        queryClient.setQueryData(getObterLandingQueryKey(landing.id), atualizada);
        void queryClient.invalidateQueries({ queryKey: getListarLandingsQueryKey() });
        informarSujo(false);
        reset({ slug: atualizada.slug ?? '' }, RESET_MANUAL);
        salvou = true;
      } catch (erro) {
        if (erro instanceof ErroApi && CODIGOS_ERRO_SLUG.includes(erro.codigo)) {
          setError('slug', { message: erro.detail }, { shouldFocus: true });
        } else if (!aplicarErrosDosCampos(erro, setError, CAMPOS_SLUG)) {
          definirErroEnvio(erro);
        }
      }
    })();
    return salvou;
  }

  function descartar() {
    definirErroEnvio(null);
    informarSujo(false);
    reset(valores, RESET_MANUAL);
  }

  useImperativeHandle(ref, () => ({ salvar, descartar }));

  if (!landing.slugEditavel) {
    return (
      <CampoFormulario
        rotulo="Endereço (slug)"
        dica="O endereço não muda depois da primeira publicação."
      >
        <Entrada readOnly value={landing.slug ?? ''} />
      </CampoFormulario>
    );
  }

  return (
    <form
      noValidate
      aria-label="Endereço da landing"
      onSubmit={(evento) => {
        evento.preventDefault();
        void salvar().then((salvou) => {
          if (salvou) exibirToast({ tom: 'sucesso', titulo: MENSAGEM_ENDERECO_SALVO });
        });
      }}
    >
      <fieldset disabled={atualizar.isPending} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">Endereço da landing</legend>
        <div className="flex flex-col gap-3">
          <AvisoErroApi erro={erroEnvio} focar />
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
                slugAtual={landing.slug}
              />
            )}
          />
          <div>
            <Botao type="submit" disabled={!isDirty} carregando={atualizar.isPending}>
              Salvar endereço
            </Botao>
          </div>
        </div>
      </fieldset>
    </form>
  );
}
