import { statusRecarga, type StatusRecarga } from '@/compartilhado/dominio/status-recarga';
import { SeloStatus } from './selo-status';

export interface PropsSeloStatusRecarga {
  status: StatusRecarga;
  className?: string;
}

/** Selo do status da recarga Pix: aplica o mapa único `statusRecarga` ao `SeloStatus`. */
export function SeloStatusRecarga({ status, className }: PropsSeloStatusRecarga) {
  const { rotulo, tom } = statusRecarga[status];
  const pulsar = 'pulsar' in statusRecarga[status];
  return (
    <SeloStatus tom={tom} ponto pulsar={pulsar} {...(className !== undefined && { className })}>
      {rotulo}
    </SeloStatus>
  );
}
