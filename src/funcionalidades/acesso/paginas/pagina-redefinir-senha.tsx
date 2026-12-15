import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { LinkIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useRedefinirSenha } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { redefinirSenhaBodyTokenRegExp } from '@/compartilhado/api/gerado/zod/autenticacao/autenticacao.zod';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { EntradaSenha } from '@/compartilhado/ui/entrada-senha';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { exibirToast } from '@/compartilhado/ui/toast';
import { aplicarErrosDosCampos } from '@/compartilhado/utilitarios/mensagens-formulario';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import {
  esquemaRedefinirSenha,
  mensagensAcesso,
  type ValoresRedefinirSenha,
} from '../esquemas/esquemas-acesso';

export const MENSAGEM_LINK_REDEFINICAO_INVALIDO = 'Este link de redefinição é inválido ou venceu.';
export const MENSAGEM_SENHA_ALTERADA =
  'Senha alterada. Entre com a nova senha; suas outras sessões foram encerradas.';

/** Erro que significa link ruim: o código próprio ou o `token` recusado pela validação. */
function ehLinkInvalido(erro: unknown): boolean {
  if (!(erro instanceof ErroApi) || erro.status !== 400) return false;
  return (
    erro.codigo === 'IDENTIDADE_TOKEN_INVALIDO' || erro.erros.some(({ campo }) => campo === 'token')
  );
}

function LinkInvalido() {
  return (
    <EstadoVazio
      icone={<LinkIcon size={18} />}
      titulo={MENSAGEM_LINK_REDEFINICAO_INVALIDO}
      acao={
        <Link to="/esqueci-senha" className={classesBotao({ variante: 'primario' })}>
          Pedir novo link
        </Link>
      }
    />
  );
}

/** `/redefinir-senha?token=` (RF26, RF27). */
export function PaginaRedefinirSenha() {
  const [busca] = useSearchParams();
  const token = busca.get('token') ?? '';
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const [erroEnvio, definirErroEnvio] = useState<unknown>(null);
  const [linkInvalido, definirLinkInvalido] = useState(!redefinirSenhaBodyTokenRegExp.test(token));
  const formulario = useForm<ValoresRedefinirSenha>({
    resolver: zodResolver(esquemaRedefinirSenha, mensagensAcesso),
    mode: 'onTouched',
    defaultValues: { novaSenha: '', confirmacao: '' },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = formulario;
  const redefinir = useRedefinirSenha({ mutation: { meta: { erroTratadoNaTela: true } } });

  const enviar = handleSubmit(({ novaSenha }) => {
    definirErroEnvio(null);
    redefinir.mutate(
      { data: { token, novaSenha } },
      {
        onSuccess: () => {
          void (async () => {
            await navegar('/entrar', { replace: true });
            // As sessões foram encerradas na API: nada do cache anterior vale.
            queryClient.clear();
            exibirToast({ tom: 'sucesso', titulo: MENSAGEM_SENHA_ALTERADA });
          })();
        },
        onError: (erro) => {
          if (ehLinkInvalido(erro)) {
            definirLinkInvalido(true);
            return;
          }
          if (aplicarErrosDosCampos(erro, setError, ['novaSenha'])) return;
          definirErroEnvio(erro);
        },
      },
    );
  });

  return (
    <>
      <CabecalhoAcesso
        titulo="Redefinir senha"
        {...(!linkInvalido && { descricao: 'Crie uma nova senha para sua conta.' })}
      />
      {linkInvalido ? (
        <LinkInvalido />
      ) : (
        <form noValidate className="flex flex-col gap-4" onSubmit={(evento) => void enviar(evento)}>
          <AvisoErroApi erro={erroEnvio} />
          <CampoFormulario
            rotulo="Nova senha"
            dica="De 12 a 128 caracteres, diferente do e-mail."
            erro={errors.novaSenha?.message}
            obrigatorio
          >
            <EntradaSenha autoComplete="new-password" {...register('novaSenha')} />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Repita a nova senha"
            erro={errors.confirmacao?.message}
            obrigatorio
          >
            <EntradaSenha autoComplete="new-password" {...register('confirmacao')} />
          </CampoFormulario>
          <Botao
            type="submit"
            variante="primario"
            tamanho="lg"
            className="w-full"
            carregando={redefinir.isPending}
          >
            Salvar nova senha
          </Botao>
        </form>
      )}
    </>
  );
}
