import { statusLanding, type StatusLanding } from '@/compartilhado/dominio/status-landing';
import { SeloStatus } from './selo-status';

export interface PropsSeloStatusLanding {
  status: StatusLanding;
  className?: string;
}

/**
 * Selo do status da landing: aplica o mapa único `statusLanding` ao `SeloStatus`. Usado pela
 * área do cliente (spec 007) e pelo painel da plataforma (spec 008).
 */
export function SeloStatusLanding({ status, className }: PropsSeloStatusLanding) {
  const config = statusLanding[status];
  return (
    <SeloStatus
      tom={config.tom}
      ponto={'ponto' in config}
      {...(className !== undefined && { className })}
    >
      {config.rotulo}
    </SeloStatus>
  );
}
