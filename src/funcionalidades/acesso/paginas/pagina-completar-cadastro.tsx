import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useCompletarCadastro } from '@/compartilhado/api/gerado/hooks/conta/conta';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { EntradaDocumento } from '@/compartilhado/ui/entrada-documento';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import {
  esquemaCompletarCadastro,
  mensagensAcesso,
  type ValoresCompletarCadastro,
} from '../esquemas/esquemas-acesso';
import { useSairParaEntrada } from '../hooks/use-sair-para-entrada';

/** `/completar-cadastro` (RF28): CPF ou CNPJ de quem entrou pelo Google. */
export function PaginaCompletarCadastro() {
  const sessao = useSessao();
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const saida = useSairParaEntrada();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const formulario = useForm<ValoresCompletarCadastro>({
    resolver: zodResolver(esquemaCompletarCadastro, mensagensAcesso),
    mode: 'onTouched',
    defaultValues: { documento: '' },
  });
  const completar = useCompletarCadastro({ mutation: { meta: { erroTratadoNaTela: true } } });

  const enviar = formulario.handleSubmit((valores) => {
    definirErroEnvio(null);
    completar.mutate(
      { data: valores },
      {
        onSuccess: (atual) => {
          void (async () => {
            queryClient.setQueryData(chaveSessao(), atual);
            await navegar('/');
          })();
        },
        onError: (erro) => {
          void (async () => {
            if (erro instanceof ErroApi && erro.codigo === 'IDENTIDADE_CADASTRO_JA_COMPLETO') {
              await queryClient.invalidateQueries({ queryKey: chaveSessao() });
              await navegar('/');
              return;
            }
            if (aplicarErrosDosCampos(erro, formulario.setError, ['documento'])) return;
            definirErroEnvio(erro);
          })();
        },
      },
    );
  });

  if (sessao?.usuario.cadastroCompleto === true && !completar.isPending) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <CabecalhoAcesso
        titulo="Complete seu cadastro"
        descricao="Falta só o CPF ou CNPJ para liberar sua conta."
      />
      <form noValidate className="flex flex-col gap-4" onSubmit={(evento) => void enviar(evento)}>
        <AvisoErroApi erro={erroEnvio} />
        <Controller
          control={formulario.control}
          name="documento"
          render={({ field, fieldState }) => (
            <CampoFormulario rotulo="CPF ou CNPJ" erro={fieldState.error?.message} obrigatorio>
              <EntradaDocumento
                ref={field.ref}
                name={field.name}
                valor={field.value}
                aoMudar={field.onChange}
                onBlur={field.onBlur}
              />
            </CampoFormulario>
          )}
        />
        <Botao
          type="submit"
          variante="primario"
          tamanho="lg"
          className="w-full"
          carregando={completar.isPending}
        >
          Continuar
        </Botao>
        <Botao
          variante="fantasma"
          className="w-full"
          carregando={saida.pendente}
          onClick={() => {
            saida.sair();
          }}
        >
          Sair
        </Botao>
      </form>
    </>
  );
}
