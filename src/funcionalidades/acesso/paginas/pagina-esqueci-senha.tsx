import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { useEsqueciSenha } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { Turnstile } from '../componentes/turnstile';
import {
  esquemaEsqueciSenha,
  mensagensAcesso,
  type ValoresEsqueciSenha,
} from '../esquemas/esquemas-acesso';
import { ROTULO_AGUARDANDO_TURNSTILE, useTurnstile } from '../hooks/use-turnstile';

/** `/esqueci-senha` (RF25). Também é o caminho para criar senha em conta só do Google. */
export function PaginaEsqueciSenha() {
  const { token, aoMudarToken, controle, reiniciar } = useTurnstile();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const formulario = useForm<ValoresEsqueciSenha>({
    resolver: zodResolver(esquemaEsqueciSenha, mensagensAcesso),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = formulario;
  const esqueci = useEsqueciSenha({ mutation: { meta: { erroTratadoNaTela: true } } });

  const enviar = handleSubmit((valores) => {
    if (token === null) return;
    definirErroEnvio(null);
    esqueci.mutate(
      { data: { ...valores, tokenTurnstile: token } },
      {
        onError: (erro) => {
          if (aplicarErrosDosCampos(erro, setError, ['email'])) return;
          definirErroEnvio(erro);
        },
        onSettled: reiniciar,
      },
    );
  });

  if (esqueci.isSuccess) {
    return (
      <>
        <CabecalhoAcesso titulo="Esqueci minha senha" />
        <EstadoVazio
          icone={<MailCheck size={18} />}
          titulo="Confira seu e-mail"
          descricao={esqueci.data.mensagem}
          acao={
            <Link to="/entrar" className={classesBotao({ variante: 'primario' })}>
              Voltar para entrar
            </Link>
          }
        />
      </>
    );
  }

  return (
    <>
      <CabecalhoAcesso
        titulo="Esqueci minha senha"
        descricao="Informe seu e-mail e enviaremos um link para criar uma nova senha."
      />
      <form noValidate className="flex flex-col gap-4" onSubmit={(evento) => void enviar(evento)}>
        <AvisoErroApi erro={erroEnvio} />
        <CampoFormulario rotulo="E-mail" erro={errors.email?.message} obrigatorio>
          <Entrada type="email" autoComplete="email" {...register('email')} />
        </CampoFormulario>
        <Turnstile acao="redefinicao" aoMudarToken={aoMudarToken} ref={controle} />
        <Botao
          type="submit"
          variante="primario"
          tamanho="lg"
          className="w-full"
          carregando={esqueci.isPending}
          disabled={token === null}
        >
          {token === null ? ROTULO_AGUARDANDO_TURNSTILE : 'Enviar link'}
        </Botao>
        <p className="text-center text-texto-2">
          <Link to="/entrar" className="font-medium text-texto underline-offset-2 hover:underline">
            Voltar para entrar
          </Link>
        </p>
      </form>
    </>
  );
}
