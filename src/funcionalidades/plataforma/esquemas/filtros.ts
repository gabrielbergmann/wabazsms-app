import { z } from 'zod';
import {
  ListarLancamentosOrganizacaoPlataformaTipo,
  ListarLandingsPlataformaStatus,
  ListarOrganizacoesPlataformaStatus,
  ListarPedidosPlataformaNivel,
  ListarPedidosPlataformaStatus,
  ListarRecargasPlataformaStatus,
  ListarUsuariosPlataformaPerfilPlataforma,
  ListarUsuariosPlataformaStatus,
  type ListarAuditoriaPlataformaParams,
  type ListarLancamentosOrganizacaoPlataformaParams,
  type ListarLandingsPlataformaParams,
  type ListarOrganizacoesPlataformaParams,
  type ListarPedidosPlataformaParams,
  type ListarRecargasPlataformaParams,
  type ListarUsuariosPlataformaParams,
  type ObterPainelPlataformaParams,
} from '@/compartilhado/api/gerado/modelos';
import { diaEmSaoPaulo, inicioDoDiaEmSaoPaulo, somarDias } from '@/compartilhado/utilitarios/datas';

/** Itens por página das listas da plataforma (RNF01: `tamanho` 20). */
export const TAMANHO_PAGINA_PLATAFORMA = 20;

/** Período padrão do painel: os últimos 30 dias, contando hoje (RF06, ADR-007). */
export const DIAS_PADRAO_PAINEL = 30;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const dia = z.union([z.literal(''), z.string().regex(DIA)]).catch('');
const texto = z.string().trim().catch('');
/** Id digitado ou vindo de um atalho; a API valida o formato e o erro aparece na tela. */
const id = texto;
const pagina = z.coerce.number().int().min(1).catch(1);

/** Valor do enum gerado ou vazio (= "Todos"); inválido vira vazio. */
function enumOuTodos<Valores extends Readonly<Record<string, string>>>(valores: Valores) {
  return z.union([z.literal(''), z.enum(valores)]).catch('');
}

/** Só os campos preenchidos, para a chamada não levar parâmetro vazio. */
function preenchidos<Parametros extends Record<string, unknown>>(campos: Parametros) {
  return Object.fromEntries(Object.entries(campos).filter(([, valor]) => valor !== '')) as {
    [Campo in keyof Parametros]?: Exclude<Parametros[Campo], ''>;
  };
}

function paginacao(filtros: { pagina: number }) {
  return { pagina: filtros.pagina, tamanho: TAMANHO_PAGINA_PLATAFORMA };
}

// Painel ---------------------------------------------------------------------------------

export const esquemaFiltrosPainel = z.object({ de: dia, ate: dia });
export type FiltrosPainel = z.infer<typeof esquemaFiltrosPainel>;

/** Período efetivo do painel: o da URL ou os últimos 30 dias em São Paulo. */
export function periodoDoPainel(filtros: FiltrosPainel, hoje: string = diaEmSaoPaulo()) {
  const ate = filtros.ate === '' ? hoje : filtros.ate;
  const de = filtros.de === '' ? somarDias(ate, -(DIAS_PADRAO_PAINEL - 1)) : filtros.de;
  return { de, ate };
}

/**
 * `GET /v1/plataforma/painel` recebe instantes em `[de, ate)`: início do dia `de` e início do
 * dia seguinte a `ate`, ambos em São Paulo (fluxo 1).
 */
export function parametrosDoPainel(periodo: {
  de: string;
  ate: string;
}): ObterPainelPlataformaParams {
  return {
    de: inicioDoDiaEmSaoPaulo(periodo.de),
    ate: inicioDoDiaEmSaoPaulo(somarDias(periodo.ate, 1)),
  };
}

// Organizações ---------------------------------------------------------------------------

export const esquemaFiltrosOrganizacoes = z.object({
  busca: texto,
  status: enumOuTodos(ListarOrganizacoesPlataformaStatus),
  pagina,
});
export type FiltrosOrganizacoes = z.infer<typeof esquemaFiltrosOrganizacoes>;

export function parametrosOrganizacoes(f: FiltrosOrganizacoes): ListarOrganizacoesPlataformaParams {
  return { ...paginacao(f), ...preenchidos({ busca: f.busca, status: f.status }) };
}

/** Detalhe da organização: aba e filtros do extrato na URL. */
export const esquemaFiltrosOrganizacao = z.object({
  aba: z.enum(['dados', 'extrato']).catch('dados'),
  tipo: enumOuTodos(ListarLancamentosOrganizacaoPlataformaTipo),
  de: dia,
  ate: dia,
  pagina,
});
export type FiltrosOrganizacao = z.infer<typeof esquemaFiltrosOrganizacao>;

export function parametrosExtrato(
  f: FiltrosOrganizacao,
): ListarLancamentosOrganizacaoPlataformaParams {
  return { ...paginacao(f), ...preenchidos({ tipo: f.tipo, de: f.de, ate: f.ate }) };
}

// Usuários -------------------------------------------------------------------------------

export const esquemaFiltrosUsuarios = z.object({
  busca: texto,
  status: enumOuTodos(ListarUsuariosPlataformaStatus),
  perfilPlataforma: enumOuTodos(ListarUsuariosPlataformaPerfilPlataforma),
  pagina,
});
export type FiltrosUsuarios = z.infer<typeof esquemaFiltrosUsuarios>;

export function parametrosUsuarios(f: FiltrosUsuarios): ListarUsuariosPlataformaParams {
  return {
    ...paginacao(f),
    ...preenchidos({ busca: f.busca, status: f.status, perfilPlataforma: f.perfilPlataforma }),
  };
}

// Pedidos --------------------------------------------------------------------------------

export const esquemaFiltrosPedidos = z.object({
  organizacaoId: id,
  status: enumOuTodos(ListarPedidosPlataformaStatus),
  nivel: enumOuTodos(ListarPedidosPlataformaNivel),
  de: dia,
  ate: dia,
  pagina,
});
export type FiltrosPedidos = z.infer<typeof esquemaFiltrosPedidos>;

export function parametrosPedidos(f: FiltrosPedidos): ListarPedidosPlataformaParams {
  return {
    ...paginacao(f),
    ...preenchidos({
      organizacaoId: f.organizacaoId,
      status: f.status,
      nivel: f.nivel,
      de: f.de,
      ate: f.ate,
    }),
  };
}

// Recargas -------------------------------------------------------------------------------

export const esquemaFiltrosRecargas = z.object({
  organizacaoId: id,
  status: enumOuTodos(ListarRecargasPlataformaStatus),
  de: dia,
  ate: dia,
  /** Recarga vinda da notificação `/admin/recargas/:id` (RF05, ADR-006). */
  destaque: texto,
  pagina,
});
export type FiltrosRecargas = z.infer<typeof esquemaFiltrosRecargas>;

export function parametrosRecargas(f: FiltrosRecargas): ListarRecargasPlataformaParams {
  return {
    ...paginacao(f),
    ...preenchidos({ organizacaoId: f.organizacaoId, status: f.status, de: f.de, ate: f.ate }),
  };
}

// Landings -------------------------------------------------------------------------------

export const esquemaFiltrosLandings = z.object({
  organizacaoId: id,
  status: enumOuTodos(ListarLandingsPlataformaStatus),
  slug: texto,
  pagina,
});
export type FiltrosLandings = z.infer<typeof esquemaFiltrosLandings>;

export function parametrosLandings(f: FiltrosLandings): ListarLandingsPlataformaParams {
  return {
    ...paginacao(f),
    ...preenchidos({ organizacaoId: f.organizacaoId, status: f.status, slug: f.slug }),
  };
}

// Auditoria ------------------------------------------------------------------------------

export const esquemaFiltrosAuditoria = z.object({
  acao: texto,
  organizacaoId: id,
  atorId: id,
  recursoTipo: texto,
  recursoId: texto,
  de: dia,
  ate: dia,
  pagina,
});
export type FiltrosAuditoria = z.infer<typeof esquemaFiltrosAuditoria>;

export function parametrosAuditoria(f: FiltrosAuditoria): ListarAuditoriaPlataformaParams {
  return {
    ...paginacao(f),
    ...preenchidos({
      acao: f.acao,
      organizacaoId: f.organizacaoId,
      atorId: f.atorId,
      recursoTipo: f.recursoTipo,
      recursoId: f.recursoId,
      de: f.de,
      ate: f.ate,
    }),
  };
}
