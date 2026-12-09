import { statusPedido, type StatusPedido } from '@/compartilhado/dominio/status-pedido';
import { SeloStatus } from './selo-status';

export interface PropsSeloStatusPedido {
  status: StatusPedido;
  className?: string;
}

/** Selo do status do pedido: aplica o mapa único `statusPedido` ao `SeloStatus`. */
export function SeloStatusPedido({ status, className }: PropsSeloStatusPedido) {
  const { rotulo, tom } = statusPedido[status];
  const pulsar = 'pulsar' in statusPedido[status];
  return (
    <SeloStatus tom={tom} ponto pulsar={pulsar} {...(className !== undefined && { className })}>
      {rotulo}
    </SeloStatus>
  );
}
