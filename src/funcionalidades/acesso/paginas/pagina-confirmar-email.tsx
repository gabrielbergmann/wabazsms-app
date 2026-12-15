import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MailCheck, MailX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useConfirmarEmail } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { chaveSessao, opcoesConsultaSessao } from '@/compartilhado/api/sessao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { Carregando } from '@/compartilhado/ui/carregando';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { exibirToast } from '@/compartilhado/ui/toast';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { useReenviarConfirmacao } from '../hooks/use-reenviar-confirmacao';
import { useSairParaEntrada } from '../hooks/use-sair-para-entrada';

export const MENSAGEM_LINK_CONFIRMACAO_INVALIDO = 'Este link de confirmação é inválido ou venceu.';
export const MENSAGEM_AINDA_NAO_CONFIRMADO =
  'Seu e-mail ainda não foi confirmado. Abra o link que enviamos.';
const ENTRAR_PARA_CONFIRMAR = `/entrar?voltar=${encodeURIComponent('/confirmar-email')}`;

/** Modo com `?token=` (RF13, RF14): confirma uma única vez, com ou sem sessão. */
function ConfirmacaoPorLink({ token }: { token: string }) {
  const queryClient = useQueryClient();
  const sessao = useQuery({ ...opcoesConsultaSessao(), retry: false });
  const comSessao = sessao.data !== undefined;
  const confirmar = useConfirmarEmail({ mutation: { meta: { erroTratadoNaTela: true } } });
  const reenvio = useReenviarConfirmacao();
  const disparou = useRef(false);
  const { mutate } = confirmar;

  useEffect(() => {
    // O modo estrito do React roda o efeito duas vezes; o token só pode ser usado uma.
    if (disparou.current) return;
    disparou.current = true;
    mutate(
      { data: { token } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: chaveSessao() });
        },
      },
    );
  }, [mutate, queryClient, token]);

  if (confirmar.isPending || confirmar.isIdle || sessao.isPending) {
    return (
      <div className="grid place-items-center py-10">
        <Carregando rotulo="Confirmando seu e-mail…" mostrarRotulo />
      </div>
    );
  }

  if (confirmar.isSuccess) {
    return (
      <EstadoVazio
        icone={<MailCheck size={18} />}
        titulo="E-mail confirmado"
        descricao="Tudo certo com seu e-mail."
        acao={
          comSessao ? (
            <Link to="/" className={classesBotao({ variante: 'primario' })}>
              Continuar
            </Link>
          ) : (
            <Link to="/entrar" className={classesBotao({ variante: 'primario' })}>
              Entrar
            </Link>
          )
        }
      />
    );
  }

  const erro = confirmar.error;
  // 400: `IDENTIDADE_TOKEN_INVALIDO` ou token fora do formato (link cortado).
  if (erro instanceof ErroApi && erro.status === 400) {
    return (
      <div className="flex flex-col gap-4">
        <AvisoErroApi erro={reenvio.erro} />
        <EstadoVazio
          icone={<MailX size={18} />}
          titulo={MENSAGEM_LINK_CONFIRMACAO_INVALIDO}
          acao={
            comSessao ? (
              <Botao variante="primario" carregando={reenvio.pendente} onClick={reenvio.reenviar}>
                Reenviar e-mail
              </Botao>
            ) : (
              <Link to={ENTRAR_PARA_CONFIRMAR} className={classesBotao({ variante: 'primario' })}>
                Entrar para pedir um novo link
              </Link>
            )
          }
        />
      </div>
    );
  }
  return <AvisoErroApi erro={erro} />;
}

/** Modo sem token (RF15, RF16): a guarda já exigiu sessão. */
function AguardandoConfirmacao() {
  const sessao = useSessao();
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const reenvio = useReenviarConfirmacao();
  const saida = useSairParaEntrada();

  async function jaConfirmei() {
    const atual = await queryClient.query({ ...opcoesConsultaSessao(), staleTime: 0 });
    if (atual.usuario.emailConfirmado) {
      await navegar('/');
      return;
    }
    exibirToast({ tom: 'info', titulo: MENSAGEM_AINDA_NAO_CONFIRMADO });
  }

  if (sessao === undefined) return null;
  if (sessao.usuario.emailConfirmado) return <Navigate to="/" replace />;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-texto-2">
        Enviamos um link de confirmação para{' '}
        <strong className="font-semibold text-texto">{sessao.usuario.email}</strong>. Abra o e-mail
        e clique no link para liberar sua conta.
      </p>
      <AvisoErroApi erro={reenvio.erro} />
      <div className="flex flex-col gap-2">
        <Botao
          variante="primario"
          tamanho="lg"
          className="w-full"
          onClick={() => void jaConfirmei()}
        >
          Já confirmei
        </Botao>
        <Botao
          tamanho="lg"
          className="w-full"
          carregando={reenvio.pendente}
          onClick={reenvio.reenviar}
        >
          Reenviar e-mail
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
      </div>
    </div>
  );
}

/** `/confirmar-email`, com dois modos (ADR-008). */
export function PaginaConfirmarEmail() {
  const [busca] = useSearchParams();
  const token = busca.get('token');
  return (
    <>
      <CabecalhoAcesso titulo="Confirme seu e-mail" />
      {token === null ? <AguardandoConfirmacao /> : <ConfirmacaoPorLink token={token} />}
    </>
  );
}
