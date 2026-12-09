import { statusLanding, type StatusLanding } from '@/compartilhado/dominio/status-landing';
import { SeloStatus } from '@/compartilhado/ui/selo-status';

/** Selo do status da landing: aplica o mapa único `statusLanding` ao `SeloStatus`. */
export function SeloLanding({ status }: { status: StatusLanding }) {
  const config = statusLanding[status];
  return (
    <SeloStatus tom={config.tom} ponto={'ponto' in config}>
      {config.rotulo}
    </SeloStatus>
  );
}
