import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useCadastrar } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import type { CadastroEntrada } from '@/compartilhado/api/gerado/modelos';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EntradaDocumento } from '@/compartilhado/ui/entrada-documento';
import { EntradaSenha } from '@/compartilhado/ui/entrada-senha';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BotaoGoogle } from '../componentes/botao-google';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { Turnstile } from '../componentes/turnstile';
import { comVoltar } from '../dominio/voltar';
import {
  esquemaCadastro,
  mensagensCadastro,
  type ValoresCadastro,
} from '../esquemas/esquemas-acesso';
import { opcoesConsultaConvite } from '../hooks/opcoes-consulta-convite';
import { ROTULO_AGUARDANDO_TURNSTILE, useTurnstile } from '../hooks/use-turnstile';

export const MENSAGEM_CONVITE_INVALIDO_CADASTRO =
  'Este convite é inválido ou venceu. Você pode criar sua conta mesmo assim.';

const CAMPOS_CADASTRO = ['nome', 'email', 'senha', 'documento'] as const;

/** `/cadastro`, com ou sem `?convite=` (RF09 a RF12). */
export function PaginaCadastro() {
  const [busca] = useSearchParams();
  const voltar = busca.get('voltar');
  const tokenConvite = busca.get('convite') ?? '';
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const { token, aoMudarToken, controle, reiniciar } = useTurnstile();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const [emailJaCadastrado, definirEmailJaCadastrado] = useState(false);
  const convite = useQuery({
    ...opcoesConsultaConvite(tokenConvite),
    enabled: tokenConvite !== '',
  });
  const formulario = useForm<ValoresCadastro>({
    resolver: zodResolver(esquemaCadastro, mensagensCadastro),
    mode: 'onTouched',
    defaultValues: { nome: '', email: '', senha: '', documento: '' },
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = formulario;
  const cadastrar = useCadastrar({ mutation: { meta: { erroTratadoNaTela: true } } });
  const emailDoConvite = convite.data?.email;

  useEffect(() => {
    if (emailDoConvite !== undefined) setValue('email', emailDoConvite);
  }, [emailDoConvite, setValue]);

  const enviar = handleSubmit((valores) => {
    if (token === null) return;
    definirErroEnvio(null);
    definirEmailJaCadastrado(false);
    const dados: CadastroEntrada = { ...valores, tokenTurnstile: token };
    // Só com convite válido: um token vencido faria a API recusar o cadastro inteiro.
    if (convite.data !== undefined) dados.tokenConvite = tokenConvite;
    cadastrar.mutate(
      { data: dados },
      {
        onSuccess: (sessao) => {
          void (async () => {
            queryClient.clear();
            queryClient.setQueryData(chaveSessao(), sessao);
            await navegar(sessao.usuario.emailConfirmado ? '/' : '/confirmar-email');
          })();
        },
        onError: (erro) => {
          if (erro instanceof ErroApi && erro.codigo === 'IDENTIDADE_EMAIL_JA_CADASTRADO') {
            definirEmailJaCadastrado(true);
            setError('email', { type: 'api', message: erro.detail }, { shouldFocus: true });
            return;
          }
          if (aplicarErrosDosCampos(erro, setError, CAMPOS_CADASTRO)) return;
          definirErroEnvio(erro);
        },
        onSettled: reiniciar,
      },
    );
  });

  const carregandoConvite = tokenConvite !== '' && convite.isPending;

  return (
    <>
      <CabecalhoAcesso
        titulo="Criar conta"
        descricao="Comece a comprar números e ativar seus WhatsApps."
      />
      <div className="flex flex-col gap-4">
        {carregandoConvite && <Esqueleto linhas={2} rotulo="Carregando convite…" />}
        {convite.data !== undefined && (
          <Aviso tom="info" titulo={`Convite para ${convite.data.organizacaoNome}`}>
            Você vai entrar como {rotuloPerfil[convite.data.perfil]}.
          </Aviso>
        )}
        {convite.isError && <Aviso tom="alerta">{MENSAGEM_CONVITE_INVALIDO_CADASTRO}</Aviso>}
        <AvisoErroApi erro={erroEnvio} />
        {!carregandoConvite && <BotaoGoogle voltar={voltar} />}
        <form noValidate className="flex flex-col gap-4" onSubmit={(evento) => void enviar(evento)}>
          <CampoFormulario rotulo="Nome" erro={errors.nome?.message} obrigatorio>
            <Entrada autoComplete="name" {...register('nome')} />
          </CampoFormulario>
          <div className="flex flex-col gap-1.5">
            <CampoFormulario
              rotulo="E-mail"
              erro={errors.email?.message}
              obrigatorio
              {...(emailDoConvite !== undefined && { dica: 'E-mail do convite.' })}
            >
              <Entrada
                type="email"
                autoComplete="email"
                readOnly={emailDoConvite !== undefined}
                {...register('email')}
              />
            </CampoFormulario>
            {emailJaCadastrado && (
              <p className="text-[12.5px] text-texto-2">
                <Link
                  to={comVoltar('/entrar', voltar)}
                  className="font-medium text-texto underline"
                >
                  Entrar
                </Link>
                {' · '}
                <Link to="/esqueci-senha" className="font-medium text-texto underline">
                  Esqueci minha senha
                </Link>
              </p>
            )}
          </div>
          <CampoFormulario
            rotulo="Senha"
            dica="De 12 a 128 caracteres, diferente do e-mail."
            erro={errors.senha?.message}
            obrigatorio
          >
            <EntradaSenha autoComplete="new-password" {...register('senha')} />
          </CampoFormulario>
          <Controller
            control={control}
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
          <Turnstile acao="cadastro" aoMudarToken={aoMudarToken} ref={controle} />
          <Botao
            type="submit"
            variante="primario"
            tamanho="lg"
            className="w-full"
            carregando={cadastrar.isPending}
            disabled={token === null || carregandoConvite}
          >
            {token === null ? ROTULO_AGUARDANDO_TURNSTILE : 'Criar conta'}
          </Botao>
        </form>
        <p className="text-center text-texto-2">
          Já tem conta?{' '}
          <Link
            to={comVoltar('/entrar', voltar)}
            className="font-medium text-texto underline-offset-2 hover:underline"
          >
            Entrar
          </Link>
        </p>
      </div>
    </>
  );
}
