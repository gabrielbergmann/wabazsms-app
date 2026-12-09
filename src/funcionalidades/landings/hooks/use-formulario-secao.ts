import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useImperativeHandle, useState, type Ref } from 'react';
import { useForm, type FieldPath, type FieldValues, type Resolver } from 'react-hook-form';
import {
  getListarLandingsQueryKey,
  getObterLandingQueryKey,
  useAtualizarLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { Landing, SecoesLanding } from '@/compartilhado/api/gerado/modelos';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { campoNaSecao, type SecaoLanding } from '../dominio/etapas-landing';

/**
 * O `reset()` herda o `resetOptions` do `useForm`: sem desligar o `keepDirtyValues`, salvar e
 * descartar manteriam o texto editado (mesmo cuidado da spec 005).
 */
const RESET_MANUAL = { keepDirtyValues: false, keepFieldsRef: true } as const;

export interface OpcoesFormularioSecao<Valores extends FieldValues> {
  landing: Landing;
  secao: SecaoLanding;
  resolver: Resolver<Valores>;
  valores: (landing: Landing) => Valores;
  /** Corpo `dados` do `PATCH` com só a seção da etapa (RF10). */
  corpo: (valores: Valores, landing: Landing) => SecoesLanding;
  /** Campos que recebem os `erros[]` da API (RF11). */
  campos: readonly FieldPath<Valores>[];
  informarSujo: (sujo: boolean) => void;
  /** A página da edição usa para salvar ou descartar pela `BarraSalvar` (RF15). */
  ref?: Ref<AcoesEtapa> | undefined;
}

/** O que a página da edição pede à etapa aberta quando a navegação fica retida (RF15). */
export interface AcoesEtapa {
  /** Valida e salva; `true` quando gravou. */
  salvar: () => Promise<boolean>;
  descartar: () => void;
}

/**
 * Formulário de uma etapa (ADR-001): começa com `dados.{secao}`, valida com o esquema da seção
 * e salva só ela em `PATCH /v1/landings/{id}`; a resposta substitui o detalhe no cache e os
 * `erros[]` da API voltam para os campos.
 */
export function useFormularioSecao<Valores extends FieldValues>({
  landing,
  secao,
  resolver,
  valores,
  corpo,
  campos,
  informarSujo,
  ref,
}: OpcoesFormularioSecao<Valores>) {
  const queryClient = useQueryClient();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const formulario = useForm<Valores>({
    resolver,
    mode: 'onTouched',
    // Uma nova versão vinda da API (ex.: depois de enviar imagem) não apaga o que está sendo editado.
    values: valores(landing),
    resetOptions: { keepDirtyValues: true },
  });
  const atualizar = useAtualizarLanding({ mutation: { meta: { erroTratadoNaTela: true } } });
  const { isDirty } = formulario.formState;

  useEffect(() => {
    informarSujo(isDirty);
    // Etapa que sai da tela não segura mais a navegação.
    return () => {
      informarSujo(false);
    };
  }, [isDirty, informarSujo]);

  /** Valida e salva a etapa; devolve a landing salva ou `null` (inválida ou recusada). */
  async function salvar(): Promise<Landing | null> {
    let salva: Landing | null = null;
    await formulario.handleSubmit(async (validos) => {
      definirErroEnvio(null);
      try {
        const atualizada = await atualizar.mutateAsync({
          id: landing.id,
          data: { dados: corpo(validos, landing) },
        });
        queryClient.setQueryData(getObterLandingQueryKey(landing.id), atualizada);
        void queryClient.invalidateQueries({ queryKey: getListarLandingsQueryKey() });
        // Libera a navegação antes de a etapa avançar (o efeito acima só roda depois).
        informarSujo(false);
        formulario.reset(valores(atualizada), RESET_MANUAL);
        salva = atualizada;
      } catch (erro) {
        const noCampo = aplicarErrosDosCampos(erro, formulario.setError, campos, (campo) =>
          campoNaSecao(secao, campo),
        );
        if (!noCampo) definirErroEnvio(erro);
      }
    })();
    return salva;
  }

  function descartar() {
    definirErroEnvio(null);
    informarSujo(false);
    formulario.reset(valores(landing), RESET_MANUAL);
  }

  useImperativeHandle(ref, () => ({
    salvar: async () => (await salvar()) !== null,
    descartar,
  }));

  return { formulario, salvar, descartar, salvando: atualizar.isPending, erroEnvio };
}
