import type { PedidoDetalheStatus } from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/** Status do pedido (enum gerado pelo Orval; igual no detalhe e no resumo). */
export type StatusPedido = PedidoDetalheStatus;

/** Rótulo, tom e pulso do selo de cada status (spec 003 do app, "Domínio e hooks"). */
export const statusPedido = {
  CRIADO: { rotulo: 'Criado', tom: 'info', pulsar: true },
  AGUARDANDO_CODIGO: { rotulo: 'Aguardando código', tom: 'alerta', pulsar: true },
  CODIGO_RECEBIDO: { rotulo: 'Código recebido', tom: 'sucesso' },
  CONCLUIDO: { rotulo: 'Concluído', tom: 'sucesso' },
  CANCELADO: { rotulo: 'Cancelado', tom: 'neutro' },
  EXPIRADO: { rotulo: 'Expirado', tom: 'neutro' },
} as const satisfies Record<StatusPedido, ConfigSelo>;

/** Todos os status, na ordem em que os filtros os oferecem. */
export const STATUS_PEDIDO = Object.keys(statusPedido) as StatusPedido[];

/** Pedido ainda sem desfecho (RF03). */
export const STATUS_EM_ANDAMENTO = [
  'CRIADO',
  'AGUARDANDO_CODIGO',
] as const satisfies readonly StatusPedido[];

/** Pedido que entregou o código: numerador da taxa de sucesso (RF02, ADR-001). */
export const STATUS_COM_CODIGO = [
  'CODIGO_RECEBIDO',
  'CONCLUIDO',
] as const satisfies readonly StatusPedido[];

/** Pedido com desfecho: divisor da taxa de sucesso (RF02, ADR-001). */
export const STATUS_FINALIZADOS = [
  'CODIGO_RECEBIDO',
  'CONCLUIDO',
  'EXPIRADO',
  'CANCELADO',
] as const satisfies readonly StatusPedido[];

export function ehStatusPedido(valor: string): valor is StatusPedido {
  return valor in statusPedido;
}

/** Lista de status no formato do filtro da API (`status=A,B`). */
export function juntarStatus(status: readonly StatusPedido[]): string {
  return status.join(',');
}

/** `"A,B,x"` -> `['A', 'B']`: ignora o que não é status. */
export function separarStatus(texto: string): StatusPedido[] {
  return texto.split(',').filter(ehStatusPedido);
}
