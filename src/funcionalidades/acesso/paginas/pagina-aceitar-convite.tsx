import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MailX, UsersRound } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useAceitarConvite } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { chaveSessao, opcoesConsultaSessao } from '@/compartilhado/api/sessao';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { opcoesConsultaConvite } from '../hooks/opcoes-consulta-convite';
import { useSairParaEntrada } from '../hooks/use-sair-para-entrada';

export const MENSAGEM_CONVITE_INVALIDO =
  'Este convite é inválido ou venceu. Peça um novo ao Admin da organização.';
export const MENSAGEM_JA_MEMBRO = 'Você já faz parte desta organização.';

function ehConviteInvalido(erro: unknown): boolean {
  return erro instanceof ErroApi && erro.status === 400;
}

function ehCodigo(erro: unknown, codigo: string): boolean {
  return erro instanceof ErroApi && erro.codigo === codigo;
}

function ConviteInvalido() {
  return (
    <EstadoVazio
      icone={<MailX size={18} />}
      titulo={MENSAGEM_CONVITE_INVALIDO}
      acao={
        <Link to="/" className={classesBotao({ variante: 'primario' })}>
          Ir para o início
        </Link>
      }
    />
  );
}

/** `/convites/aceitar?token=` (RF37 a RF40, ADR-009; rotas da spec 003 da API). */
export function PaginaAceitarConvite() {
  const [busca] = useSearchParams();
  const token = busca.get('token') ?? '';
  const local = useLocation();
  const paginaConvite = `${local.pathname}${local.search}`;
  const entrarVoltando = `/entrar?voltar=${encodeURIComponent(paginaConvite)}`;
  const navegar = useNavigate();
  const queryClient = useQueryClient();
  const saida = useSairParaEntrada();
  const convite = useQuery({ ...opcoesConsultaConvite(token), enabled: token !== '' });
  const sessao = useQuery({ ...opcoesConsultaSessao(), retry: false });
  const aceite = useAceitarConvite({
    mutation: {
      meta: { erroTratadoNaTela: true },
      onSuccess: async (atual) => {
        queryClient.setQueryData(chaveSessao(), atual);
        await queryClient.invalidateQueries({
          predicate: (consulta) => consulta.queryKey[0] !== chaveSessao()[0],
        });
        exibirToast({
          tom: 'sucesso',
          titulo: `Agora você faz parte de ${convite.data?.organizacaoNome ?? 'a organização'}.`,
        });
        await navegar('/');
      },
    },
  });

  const cabecalho = <CabecalhoAcesso titulo="Convite" />;
  if (token === '' || ehConviteInvalido(convite.error) || ehConviteInvalido(aceite.error)) {
    return (
      <>
        {cabecalho}
        <ConviteInvalido />
      </>
    );
  }
  if (convite.isError) {
    return (
      <>
        {cabecalho}
        <AvisoErroApi erro={convite.error} />
      </>
    );
  }
  if (convite.isPending || sessao.isPending) {
    return (
      <>
        {cabecalho}
        <Esqueleto linhas={4} rotulo="Carregando convite…" />
      </>
    );
  }

  const dados = convite.data;
  const usuario = sessao.data?.usuario;
  const mesmoEmail = usuario?.email.toLowerCase() === dados.email.toLowerCase();
  const divergente =
    (usuario !== undefined && !mesmoEmail) ||
    ehCodigo(aceite.error, 'ORGANIZACAO_CONVITE_EMAIL_DIVERGENTE');

  let acoes;
  if (ehCodigo(aceite.error, 'ORGANIZACAO_CONVITE_JA_MEMBRO')) {
    acoes = (
      <Aviso
        tom="info"
        acao={
          <Link to="/" className={classesBotao({ tamanho: 'sm' })}>
            Ir para o início
          </Link>
        }
      >
        {MENSAGEM_JA_MEMBRO}
      </Aviso>
    );
  } else if (divergente) {
    acoes = (
      <Aviso tom="alerta" titulo="Este convite é para outro e-mail">
        <p>
          O convite foi enviado para <strong>{dados.email}</strong>, mas você entrou como{' '}
          <strong>{usuario?.email}</strong>.
        </p>
        <Botao
          tamanho="sm"
          className="mt-2.5"
          carregando={saida.pendente}
          onClick={() => {
            saida.sair(entrarVoltando);
          }}
        >
          Sair e entrar com outra conta
        </Botao>
      </Aviso>
    );
  } else if (usuario !== undefined) {
    acoes = (
      <>
        <AvisoErroApi erro={aceite.error} />
        <Botao
          variante="primario"
          tamanho="lg"
          className="w-full"
          carregando={aceite.isPending}
          onClick={() => {
            aceite.mutate({ data: { token } });
          }}
        >
          Aceitar convite
        </Botao>
      </>
    );
  } else if (dados.contaExistente) {
    acoes = (
      <Link to={entrarVoltando} className={classesBotao({ variante: 'primario', tamanho: 'lg' })}>
        Entrar para aceitar
      </Link>
    );
  } else {
    acoes = (
      <Link
        to={`/cadastro?convite=${encodeURIComponent(token)}`}
        className={classesBotao({ variante: 'primario', tamanho: 'lg' })}
      >
        Criar conta
      </Link>
    );
  }

  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-menu bg-superficie-3 text-texto-2"
          >
            <UsersRound size={18} />
          </span>
          <p className="text-texto-2">
            Você foi convidado para a organização{' '}
            <strong className="font-semibold text-texto">{dados.organizacaoNome}</strong>.
          </p>
        </div>
        <ListaChaveValor
          itens={[
            { chave: 'Organização', valor: dados.organizacaoNome },
            { chave: 'Perfil', valor: <SeloStatus>{rotuloPerfil[dados.perfil]}</SeloStatus> },
            { chave: 'E-mail convidado', valor: dados.email },
            { chave: 'Válido até', valor: formatarDataHora(dados.expiraEm) },
          ]}
        />
        <div className="flex flex-col gap-3">{acoes}</div>
      </div>
    </>
  );
}
