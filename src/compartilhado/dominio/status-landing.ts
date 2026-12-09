import type { LandingStatus } from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/** Status da landing de verificação (enum gerado pelo Orval). Usado pelas specs 007 e 008. */
export type StatusLanding = LandingStatus;

/** Configuração do selo da landing: além do tom, se mostra o ponto colorido. */
export interface ConfigSeloLanding extends ConfigSelo {
  ponto?: boolean;
}

/**
 * Rótulo e tom de cada status (spec 007 do app, RF02 e "Mapa de status"): `RASCUNHO` neutro,
 * `PUBLICADA` sucesso com ponto, `VENCIDA` alerta, `RETIRADA` erro, `APAGADA` neutro contorno.
 */
export const statusLanding = {
  RASCUNHO: { rotulo: 'Rascunho', tom: 'neutro' },
  PUBLICADA: { rotulo: 'Publicada', tom: 'sucesso', ponto: true },
  VENCIDA: { rotulo: 'Vencida', tom: 'alerta' },
  RETIRADA: { rotulo: 'Retirada', tom: 'erro' },
  APAGADA: { rotulo: 'Apagada', tom: 'contorno' },
} as const satisfies Record<StatusLanding, ConfigSeloLanding>;

/** Todos os status, na ordem em que os filtros os oferecem. */
export const STATUS_LANDING = Object.keys(statusLanding) as StatusLanding[];

export function ehStatusLanding(valor: string): valor is StatusLanding {
  return valor in statusLanding;
}
