import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useEntrar } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EntradaSenha } from '@/compartilhado/ui/entrada-senha';
import { caminhoSeguro } from '@/compartilhado/utilitarios/caminho-seguro';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BotaoGoogle } from '../componentes/botao-google';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { Turnstile } from '../componentes/turnstile';
import { mensagemErroGoogle } from '../dominio/erros-google';
import { comVoltar } from '../dominio/voltar';
import { esquemaEntrar, mensagensAcesso, type ValoresEntrar } from '../esquemas/esquemas-acesso';
import { ROTULO_AGUARDANDO_TURNSTILE, useTurnstile } from '../hooks/use-turnstile';

/** Bloqueio de conta ou de tentativas: o foco vai ao aviso, não à senha (RF18). */
function ehBloqueio(erro: unknown): boolean {
  return (
    erro instanceof ErroApi &&
    (erro.status === 429 || erro.codigo === 'IDENTIDADE_USUARIO_BLOQUEADO')
  );
}

/** `/entrar` (RF17 a RF21). */
export function PaginaEntrar() {
  const [busca] = useSearchParams();
  const voltar = busca.get('voltar');
  const erroGoogle = mensagemErroGoogle(busca.get('erro'));
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const { token, aoMudarToken, controle, reiniciar } = useTurnstile();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const formulario = useForm<ValoresEntrar>({
    resolver: zodResolver(esquemaEntrar, mensagensAcesso),
    mode: 'onTouched',
    defaultValues: { email: '', senha: '' },
  });
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    resetField,
    formState: { errors },
  } = formulario;
  const entrar = useEntrar({ mutation: { meta: { erroTratadoNaTela: true } } });

  const enviar = handleSubmit((valores) => {
    if (token === null) return;
    definirErroEnvio(null);
    entrar.mutate(
      { data: { ...valores, tokenTurnstile: token } },
      {
        onSuccess: ({ resultado }) => {
          void (async () => {
            if (resultado === 'SEGUNDO_FATOR_EXIGIDO') {
              await navegar(comVoltar('/entrar/segundo-fator', voltar));
              return;
            }
            // Outra pessoa pode ter usado este navegador: nada do cache anterior fica.
            queryClient.clear();
            await navegar(caminhoSeguro(voltar));
          })();
        },
        onError: (erro) => {
          if (aplicarErrosDosCampos(erro, setError, ['email', 'senha'])) return;
          definirErroEnvio(erro);
          resetField('senha');
          if (!ehBloqueio(erro)) setFocus('senha');
        },
        onSettled: reiniciar,
      },
    );
  });

  return (
    <>
      <CabecalhoAcesso titulo="Entrar" descricao="Acesse sua conta do WabazSMS." />
      <div className="flex flex-col gap-4">
        {erroGoogle !== null && <Aviso tom="erro">{erroGoogle}</Aviso>}
        <AvisoErroApi erro={erroEnvio} focar={ehBloqueio(erroEnvio)} />
        <BotaoGoogle voltar={voltar} />
        <form noValidate className="flex flex-col gap-4" onSubmit={(evento) => void enviar(evento)}>
          <CampoFormulario rotulo="E-mail" erro={errors.email?.message} obrigatorio>
            <Entrada type="email" autoComplete="email" {...register('email')} />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Senha"
            erro={errors.senha?.message}
            obrigatorio
            acaoRotulo={
              <Link
                to="/esqueci-senha"
                className="text-[12.5px] font-medium text-texto-2 underline-offset-2 hover:text-texto hover:underline"
              >
                Esqueci minha senha
              </Link>
            }
          >
            <EntradaSenha autoComplete="current-password" {...register('senha')} />
          </CampoFormulario>
          <Turnstile acao="login" aoMudarToken={aoMudarToken} ref={controle} />
          <Botao
            type="submit"
            variante="primario"
            tamanho="lg"
            className="w-full"
            carregando={entrar.isPending}
            disabled={token === null}
          >
            {token === null ? ROTULO_AGUARDANDO_TURNSTILE : 'Entrar'}
          </Botao>
        </form>
        <p className="text-center text-texto-2">
          Ainda não tem conta?{' '}
          <Link
            to={comVoltar('/cadastro', voltar)}
            className="font-medium text-texto underline-offset-2 hover:underline"
          >
            Criar conta
          </Link>
        </p>
      </div>
    </>
  );
}
