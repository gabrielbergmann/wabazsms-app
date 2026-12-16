import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { getObterCarteiraQueryKey } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import { getListarMembrosQueryKey } from '@/compartilhado/api/gerado/hooks/membros/membros';
import {
  getListarAtivacoesWabaQueryKey,
  getListarBmsMetaQueryKey,
  getListarWabasMetaQueryKey,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { getListarNotificacoesQueryKey } from '@/compartilhado/api/gerado/hooks/notificacoes/notificacoes';
import { getObterOrganizacaoQueryKey } from '@/compartilhado/api/gerado/hooks/organizacao/organizacao';
import { getListarRecargasQueryKey } from '@/compartilhado/api/gerado/hooks/recargas/recargas';
import { chaveSessao, opcoesConsultaSessao } from '@/compartilhado/api/sessao';
import {
  abrirFluxoEventos,
  EVENTO_SESSAO_ENCERRADA,
  invalidarRecurso,
  lerMotivoSessaoEncerrada,
  TIPOS_EVENTO,
  type FonteEventos,
  type MotivoSessaoEncerrada,
  type TipoEvento,
} from '@/compartilhado/api/sse';
import { configuracao } from '@/compartilhado/configuracao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { exibirToast } from '@/compartilhado/ui/toast';

const [CAMINHO_SESSAO] = chaveSessao();
const [CAMINHO_NOTIFICACOES] = getListarNotificacoesQueryKey();
const [CAMINHO_CARTEIRA] = getObterCarteiraQueryKey();
const [CAMINHO_RECARGAS] = getListarRecargasQueryKey();
const [CAMINHO_ATIVACOES_WABA] = getListarAtivacoesWabaQueryKey();
const [CAMINHO_BMS] = getListarBmsMetaQueryKey();
const [CAMINHO_WABAS] = getListarWabasMetaQueryKey();

/** Prefixos de chave invalidados por tipo de evento (RF21 da spec 001, RF05 da spec 005). */
export const RECURSOS_POR_EVENTO = {
  // Pedido mexe na reserva do saldo e nas listas da plataforma; cada etapa da ativação na WABA
  // também publica `pedido.atualizado` (spec 006 do app, RF21).
  'pedido.atualizado': [
    '/v1/pedidos',
    CAMINHO_CARTEIRA,
    '/v1/plataforma/pedidos',
    CAMINHO_ATIVACOES_WABA,
  ],
  // Saldo, extrato (`/v1/carteira/lancamentos`) e recargas, inclusive o detalhe aberto: o
  // evento não diz qual recarga mudou (spec 004 do app, RF04 e ADR-007).
  'carteira.atualizada': [CAMINHO_CARTEIRA, CAMINHO_RECARGAS],
  'notificacao.criada': [CAMINHO_NOTIFICACOES],
  // Perfil, status de membro ou dados da organização mudaram (spec 003 da API, RF08 e RF15).
  'organizacao.atualizada': [
    CAMINHO_SESSAO,
    getObterOrganizacaoQueryKey()[0],
    getListarMembrosQueryKey()[0],
  ],
  // Fim da sincronização, inclusive a que roda sozinha depois da ativação: BM, WABAs e números
  // (`/v1/meta/wabas/{id}/numeros`) (spec 006 do app, RF21a).
  'meta.bm_sincronizada': [CAMINHO_BMS, CAMINHO_WABAS],
} as const satisfies Record<TipoEvento, readonly string[]>;

const TODOS_RECURSOS = [...new Set(Object.values(RECURSOS_POR_EVENTO).flat())];

/** Textos do RF04 da spec 002. */
export const MENSAGENS_SESSAO_ENCERRADA = {
  SESSAO: 'Sua sessão foi encerrada.',
  MEMBRO: 'Seu acesso a esta organização foi encerrado.',
  ORGANIZACAO_TROCADA: 'A organização ativa mudou em outra aba.',
} as const satisfies Record<MotivoSessaoEncerrada, string>;

export interface OpcoesEventosCache {
  navegar: (destino: string) => Promise<void> | void;
  criarFonte?: (url: string) => FonteEventos;
}

/**
 * O fluxo SSE fica preso ao token com que foi aberto. Quando a própria aba troca de sessão
 * (ativar a 2FA cria uma sessão nova e encerra as outras, inclusive a antiga desta aba), o
 * fluxo antigo recebe `sessao.encerrada` mesmo com o cookie atual válido. Por isso, antes
 * de sair, pergunta à API se o cookie ainda vale.
 */
async function sessaoAindaValida(queryClient: QueryClient): Promise<boolean> {
  try {
    await queryClient.query({ ...opcoesConsultaSessao(), staleTime: 0 });
    return true;
  } catch {
    // 401 (ou API fora do ar): o lado seguro é tratar como sessão encerrada.
    return false;
  }
}

/**
 * `sessao.encerrada` (spec 002, RF04 e ADR-011): a API avisa antes de fechar o fluxo.
 * Navega antes de limpar o cache, para nenhuma tela montada refazer a busca no caminho.
 */
export async function tratarSessaoEncerrada(
  queryClient: QueryClient,
  motivo: MotivoSessaoEncerrada,
  navegar: OpcoesEventosCache['navegar'],
): Promise<void> {
  if (motivo === 'SESSAO') {
    // A sessão nova já está no cache: o fluxo reconecta com ela (ver `useEventosTempoReal`).
    if (await sessaoAindaValida(queryClient)) return;
    exibirToast({ tom: 'erro', titulo: MENSAGENS_SESSAO_ENCERRADA.SESSAO });
    await navegar('/entrar');
    queryClient.clear();
    return;
  }
  const tom = motivo === 'ORGANIZACAO_TROCADA' ? 'info' : 'erro';
  exibirToast({ tom, titulo: MENSAGENS_SESSAO_ENCERRADA[motivo] });
  if (motivo === 'MEMBRO') {
    // A sessão some do cache: a guarda do início busca a nova (sem esta organização).
    queryClient.removeQueries({ queryKey: chaveSessao() });
    await navegar('/');
  }
  await queryClient.invalidateQueries();
}

export function ligarEventosAoCache(
  queryClient: QueryClient,
  { navegar, criarFonte }: OpcoesEventosCache,
): () => void {
  return abrirFluxoEventos({
    url: `${configuracao.urlApi}/v1/eventos`,
    tipos: [...TIPOS_EVENTO, EVENTO_SESSAO_ENCERRADA],
    aoEvento: (tipo, dados) => {
      if (tipo === EVENTO_SESSAO_ENCERRADA) {
        void tratarSessaoEncerrada(queryClient, lerMotivoSessaoEncerrada(dados), navegar);
        return;
      }
      for (const recurso of RECURSOS_POR_EVENTO[tipo]) void invalidarRecurso(queryClient, recurso);
    },
    aoConectar: (reconexao) => {
      // Ao reconectar, algum evento pode ter se perdido: atualiza tudo que o fluxo cobre.
      if (!reconexao) return;
      for (const recurso of TODOS_RECURSOS) void invalidarRecurso(queryClient, recurso);
    },
    ...(criarFonte !== undefined && { criarFonte }),
  });
}

/**
 * Uma conexão SSE enquanto o layout principal estiver aberto. O fluxo vale para uma sessão e
 * uma organização ativa (spec 003 da API, RF29 e RF31): quando qualquer uma muda nesta aba
 * (troca de organização, 2FA ativada), fecha o fluxo antigo e abre outro, em vez de esperar
 * a API encerrá-lo com um aviso que não se aplica.
 */
export function useEventosTempoReal() {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const sessao = useSessao();
  const conexao = `${sessao?.sessao.id ?? ''}:${sessao?.organizacaoAtiva?.id ?? ''}`;
  useEffect(() => {
    if (conexao === ':') return;
    return ligarEventosAoCache(queryClient, { navegar });
  }, [queryClient, navegar, conexao]);
}
