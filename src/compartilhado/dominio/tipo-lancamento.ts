import type { LancamentoTipo } from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/** Tipo do lançamento da carteira (enum gerado pelo Orval). Também usado pela spec 008. */
export type TipoLancamento = LancamentoTipo;

/** Rótulo e tom de cada tipo de lançamento (spec 004 do app, "Domínio, hooks e cliente HTTP"). */
export const tipoLancamento = {
  CREDITO: { rotulo: 'Recarga', tom: 'sucesso' },
  RESERVA: { rotulo: 'Reserva', tom: 'alerta' },
  CAPTURA: { rotulo: 'Cobrança', tom: 'neutro' },
  LIBERACAO: { rotulo: 'Liberação', tom: 'info' },
  ESTORNO: { rotulo: 'Estorno', tom: 'info' },
  AJUSTE: { rotulo: 'Ajuste', tom: 'contorno' },
} as const satisfies Record<TipoLancamento, ConfigSelo>;

/** Todos os tipos, na ordem em que os filtros os oferecem. */
export const TIPOS_LANCAMENTO = Object.keys(tipoLancamento) as TipoLancamento[];

export function ehTipoLancamento(valor: string): valor is TipoLancamento {
  return valor in tipoLancamento;
}

/**
 * `"AJUSTE,xpto,CREDITO"` -> `['CREDITO', 'AJUSTE']`: ignora o que não é tipo, sem repetir e
 * sempre na ordem de `TIPOS_LANCAMENTO`, para a URL e a chamada terem um texto só.
 */
export function separarTipos(texto: string): TipoLancamento[] {
  const informados = new Set(texto.split(','));
  return TIPOS_LANCAMENTO.filter((tipo) => informados.has(tipo));
}

/** Lista de tipos no formato do filtro da API (`tipo=A,B`). */
export function juntarTipos(tipos: readonly string[]): string {
  return separarTipos(tipos.join(',')).join(',');
}
