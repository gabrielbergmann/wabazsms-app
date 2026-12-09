import type { PedidoDetalheLinhaDoTempoItemTipo } from '@/compartilhado/api/gerado/modelos';

export type TipoEventoPedido = PedidoDetalheLinhaDoTempoItemTipo;

/** Rótulo em português de cada evento da linha do tempo (RF14; o `satisfies` cobra todos). */
export const tipoEventoPedido = {
  CRIADO: 'Pedido criado',
  NUMERO_OBTIDO: 'Número obtido',
  AGUARDANDO_CODIGO: 'Aguardando código',
  NOVO_NUMERO: 'Novo número',
  CODIGO_RECEBIDO: 'Código recebido',
  NOVO_SMS_SOLICITADO: 'Novo SMS solicitado',
  NOVO_CODIGO_RECEBIDO: 'Novo código recebido',
  CONCLUIDO: 'Pedido concluído',
  CANCELADO: 'Pedido cancelado',
  EXPIRADO: 'Pedido expirado',
  ESTORNADO: 'Valor estornado',
} as const satisfies Record<TipoEventoPedido, string>;

/** Eventos que encerram o pedido sem venda: aparecem como falha na linha do tempo. */
export function eventoDeFalha(tipo: TipoEventoPedido): boolean {
  return tipo === 'CANCELADO' || tipo === 'EXPIRADO';
}
