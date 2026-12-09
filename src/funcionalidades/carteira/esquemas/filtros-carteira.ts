import { z } from 'zod';
import {
  ListarRecargasStatus,
  type ExportarExtratoCsvParams,
  type ListarLancamentosParams,
  type ListarRecargasParams,
} from '@/compartilhado/api/gerado/modelos';
import { juntarTipos } from '@/compartilhado/dominio/tipo-lancamento';

/** Itens por página do extrato e do histórico de recargas (RF20, RF22). */
export const TAMANHO_PAGINA_CARTEIRA = 20;
/** Linhas das tabelas "recentes" da página da carteira (RF02, RNF03). */
export const TAMANHO_RECENTES = 5;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const diaOuVazio = z.union([z.literal(''), z.string().regex(DIA)]).catch('');
const pagina = z.coerce.number().int().min(1).catch(1);

/**
 * Filtros de `/carteira/extrato` na URL (RF23). `tipo` fica no formato da API (`A,B`), para a
 * URL e a chamada usarem o mesmo texto (ADR-057 do PRD).
 */
export const esquemaFiltrosExtrato = z.object({
  tipo: z
    .string()
    .transform((texto) => juntarTipos(texto.split(',')))
    .catch(''),
  de: diaOuVazio,
  ate: diaOuVazio,
  pagina,
});
export type FiltrosExtrato = z.infer<typeof esquemaFiltrosExtrato>;

export const FILTROS_EXTRATO_VAZIOS = {
  tipo: '',
  de: '',
  ate: '',
} as const satisfies Partial<FiltrosExtrato>;

export function temFiltroExtrato(filtros: FiltrosExtrato): boolean {
  return filtros.tipo !== '' || filtros.de !== '' || filtros.ate !== '';
}

/** Filtros comuns ao extrato e ao CSV (RF25: o CSV usa os mesmos tipo e período). */
export function parametrosDoCsv(filtros: FiltrosExtrato): ExportarExtratoCsvParams {
  return {
    ...(filtros.tipo !== '' && { tipo: filtros.tipo }),
    ...(filtros.de !== '' && { de: filtros.de }),
    ...(filtros.ate !== '' && { ate: filtros.ate }),
  };
}

/** Parâmetros de `GET /v1/carteira/lancamentos` a partir dos filtros da URL. */
export function parametrosDoExtrato(filtros: FiltrosExtrato): ListarLancamentosParams {
  return { pagina: filtros.pagina, tamanho: TAMANHO_PAGINA_CARTEIRA, ...parametrosDoCsv(filtros) };
}

/** Filtros de `/carteira/recargas` na URL (RF20): a API filtra por um status só. */
export const esquemaFiltrosRecargas = z.object({
  status: z.union([z.literal(''), z.enum(ListarRecargasStatus)]).catch(''),
  pagina,
});
export type FiltrosRecargas = z.infer<typeof esquemaFiltrosRecargas>;

/** Parâmetros de `GET /v1/recargas` a partir dos filtros da URL. */
export function parametrosDasRecargas(filtros: FiltrosRecargas): ListarRecargasParams {
  return {
    pagina: filtros.pagina,
    tamanho: TAMANHO_PAGINA_CARTEIRA,
    ...(filtros.status !== '' && { status: filtros.status }),
  };
}
