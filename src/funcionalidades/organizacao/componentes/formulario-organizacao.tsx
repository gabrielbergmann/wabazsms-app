import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  getObterOrganizacaoQueryKey,
  useEditarOrganizacao,
} from '@/compartilhado/api/gerado/hooks/organizacao/organizacao';
import type { EditarOrganizacaoEntrada, Organizacao } from '@/compartilhado/api/gerado/modelos';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraSalvar } from '@/compartilhado/ui/barra-salvar';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EntradaDocumento } from '@/compartilhado/ui/entrada-documento';
import { exibirToast } from '@/compartilhado/ui/toast';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { mascararDocumento, normalizarDocumento } from '@/compartilhado/utilitarios/documento';
import { mascararTelefone, telefoneParaApi } from '../dominio/telefone';
import {
  CAMPOS_ORGANIZACAO,
  esquemaOrganizacao,
  mensagensOrganizacao,
  type ValoresOrganizacao,
} from '../esquemas/esquema-organizacao';

export const MENSAGEM_ORGANIZACAO_SALVA = 'Dados da organização salvos.';

/**
 * O `reset()` do React Hook Form herda o `resetOptions` do `useForm`: sem desligar o
 * `keepDirtyValues`, "Descartar" e o fim do salvamento manteriam o texto editado.
 */
const RESET_MANUAL = { keepDirtyValues: false, keepFieldsRef: true } as const;

/** Valores do formulário a partir da resposta da API (documento e telefone com máscara). */
export function valoresDaOrganizacao(organizacao: Organizacao): ValoresOrganizacao {
  return {
    nome: organizacao.nome,
    documento: mascararDocumento(organizacao.documento.numero),
    emailContato: organizacao.emailContato,
    telefone: mascararTelefone(organizacao.telefone ?? ''),
  };
}

/**
 * Só os campos que mudaram em relação à API (ADR-003 da spec 005): documento comparado sem
 * máscara e enviado só com dígitos; telefone apagado vai como `null`.
 */
export function camposAlterados(
  valores: ValoresOrganizacao,
  organizacao: Organizacao,
): EditarOrganizacaoEntrada {
  const alterados: EditarOrganizacaoEntrada = {};
  if (valores.nome !== organizacao.nome) alterados.nome = valores.nome;
  const documento = normalizarDocumento(valores.documento);
  if (documento !== normalizarDocumento(organizacao.documento.numero)) {
    alterados.documento = documento;
  }
  if (valores.emailContato !== organizacao.emailContato) {
    alterados.emailContato = valores.emailContato;
  }
  const telefone = telefoneParaApi(valores.telefone);
  if (telefone !== organizacao.telefone) alterados.telefone = telefone;
  return alterados;
}

export interface PropsFormularioOrganizacao {
  organizacao: Organizacao;
  /** Sem `organizacao:editar` na sessão, o formulário fica só de leitura. */
  podeEditar: boolean;
}

/** Dados cadastrais com a `BarraSalvar` do protótipo (RF06 a RF09). */
export function FormularioOrganizacao({ organizacao, podeEditar }: PropsFormularioOrganizacao) {
  const queryClient = useQueryClient();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const formulario = useForm<ValoresOrganizacao>({
    resolver: zodResolver(esquemaOrganizacao, mensagensOrganizacao),
    mode: 'onTouched',
    // Nova versão vinda da API (evento `organizacao.atualizada`) não apaga o que está sendo editado.
    values: valoresDaOrganizacao(organizacao),
    resetOptions: { keepDirtyValues: true },
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = formulario;
  const editar = useEditarOrganizacao({ mutation: { meta: { erroTratadoNaTela: true } } });

  function descartar() {
    definirErroEnvio(null);
    reset(valoresDaOrganizacao(organizacao), RESET_MANUAL);
  }

  const salvar = handleSubmit((valores) => {
    definirErroEnvio(null);
    const alterados = camposAlterados(valores, organizacao);
    // Só a máscara mudou: nada a gravar.
    if (Object.keys(alterados).length === 0) {
      reset(valoresDaOrganizacao(organizacao), RESET_MANUAL);
      return;
    }
    editar.mutate(
      { data: alterados },
      {
        onSuccess: (atualizada) => {
          queryClient.setQueryData(getObterOrganizacaoQueryKey(), atualizada);
          reset(valoresDaOrganizacao(atualizada), RESET_MANUAL);
          // O nome aparece no seletor e na trilha, que vêm da sessão.
          void queryClient.invalidateQueries({ queryKey: chaveSessao() });
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_ORGANIZACAO_SALVA });
        },
        onError: (erro) => {
          if (aplicarErrosDosCampos(erro, setError, CAMPOS_ORGANIZACAO)) return;
          definirErroEnvio(erro);
        },
      },
    );
  });

  return (
    <form
      noValidate
      aria-label="Dados da organização"
      onSubmit={(evento) => {
        void salvar(evento);
      }}
    >
      <fieldset disabled={!podeEditar || editar.isPending} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">Dados da organização</legend>
        <AvisoErroApi erro={erroEnvio} focar />
        <div className="grid grid-cols-2 gap-4 max-[601px]:grid-cols-1">
          <CampoFormulario rotulo="Nome da organização" erro={errors.nome?.message} obrigatorio>
            <Entrada autoComplete="organization" {...register('nome')} />
          </CampoFormulario>
          <CampoFormulario rotulo="CPF ou CNPJ" erro={errors.documento?.message} obrigatorio>
            <Controller
              control={control}
              name="documento"
              render={({ field }) => (
                <EntradaDocumento
                  name={field.name}
                  ref={field.ref}
                  valor={field.value}
                  aoMudar={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />
          </CampoFormulario>
          <CampoFormulario
            rotulo="E-mail de contato"
            erro={errors.emailContato?.message}
            obrigatorio
          >
            <Entrada type="email" autoComplete="email" {...register('emailContato')} />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Telefone"
            dica="Com DDD. Deixe em branco para não informar."
            erro={errors.telefone?.message}
          >
            <Controller
              control={control}
              name="telefone"
              render={({ field }) => (
                <Entrada
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+55 (11) 98888-7777"
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onBlur={field.onBlur}
                  onChange={(evento) => {
                    field.onChange(mascararTelefone(evento.target.value));
                  }}
                />
              )}
            />
          </CampoFormulario>
        </div>
      </fieldset>
      <BarraSalvar
        visivel={podeEditar && isDirty}
        salvando={editar.isPending}
        aoDescartar={descartar}
        aoSalvar={() => {
          void salvar();
        }}
      />
    </form>
  );
}
