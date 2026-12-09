import type { RecargaStatus } from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/** Status da recarga Pix (enum gerado pelo Orval). Também usado pela spec 008 (plataforma). */
export type StatusRecarga = RecargaStatus;

/** Rótulo, tom e pulso do selo de cada status (spec 004 do app, "Domínio, hooks e cliente HTTP"). */
export const statusRecarga = {
  PENDENTE: { rotulo: 'Aguardando pagamento', tom: 'alerta', pulsar: true },
  CONFIRMADA: { rotulo: 'Confirmada', tom: 'sucesso' },
  EXPIRADA: { rotulo: 'Expirada', tom: 'neutro' },
  FALHOU: { rotulo: 'Falhou', tom: 'erro' },
  EM_ANALISE: { rotulo: 'Em análise', tom: 'info' },
} as const satisfies Record<StatusRecarga, ConfigSelo>;

/** Todos os status, na ordem em que os filtros os oferecem. */
export const STATUS_RECARGA = Object.keys(statusRecarga) as StatusRecarga[];

export function ehStatusRecarga(valor: string): valor is StatusRecarga {
  return valor in statusRecarga;
}
