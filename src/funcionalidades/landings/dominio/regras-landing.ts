import type { DisponibilidadeSlugMotivo, Landing } from '@/compartilhado/api/gerado/modelos';
import type { StatusLanding } from '@/compartilhado/dominio/status-landing';

/** Aviso obrigatório na lista, no detalhe e na publicação (RF05, RF-LP-08). */
export const TEXTO_SEM_GARANTIA = 'A landing não garante a aprovação pela Meta.';

/** Confirmação obrigatória antes de publicar (RF25). */
export const TEXTO_CIENTE_SEM_GARANTIA = 'Entendi que a landing não garante a aprovação pela Meta';

/** Aviso da retirada pela plataforma (RF32). */
export const TEXTO_RETIRADA = 'Esta landing foi retirada do ar pela Cronn.';

/** Retirada e apagada não aceitam edição, upload, publicação nem renovação (RF08 da API). */
const STATUS_SEM_EDICAO: readonly StatusLanding[] = ['RETIRADA', 'APAGADA'];

/** A API só exclui rascunho e vencida (RF23 da API; ADR-007). */
const STATUS_EXCLUIVEIS: readonly StatusLanding[] = ['RASCUNHO', 'VENCIDA'];

export function podeEditar(status: StatusLanding): boolean {
  return !STATUS_SEM_EDICAO.includes(status);
}

export function podeExcluir(status: StatusLanding): boolean {
  return STATUS_EXCLUIVEIS.includes(status);
}

/**
 * Renovação (RF29, DP-05): publicada, ou vencida com agora antes de `renovavelAte`. A API
 * continua sendo quem decide (`LANDING_RENOVACAO_*`, RF30).
 */
export function podeRenovar(
  landing: Pick<Landing, 'status' | 'renovavelAte'>,
  agoraMs: number = Date.now(),
): boolean {
  if (landing.status === 'PUBLICADA') return true;
  if (landing.status !== 'VENCIDA' || landing.renovavelAte === null) return false;
  return agoraMs < Date.parse(landing.renovavelAte);
}

/** Texto do motivo devolvido por `GET /v1/landings/verificar-slug` (RF06). */
export const MOTIVOS_SLUG = {
  INVALIDO: 'Use de 3 a 40 letras minúsculas, números ou hífen, sem hífen no começo ou no fim.',
  RESERVADO: 'Este endereço é reservado. Escolha outro.',
  EM_USO: 'Este endereço já está em uso. Escolha outro.',
} as const satisfies Record<NonNullable<DisponibilidadeSlugMotivo>, string>;

export const TEXTO_SLUG_DISPONIVEL = 'Endereço disponível.';

/** Códigos de recusa da API que pertencem ao campo slug (RF08, RF12). */
export const CODIGOS_ERRO_SLUG: readonly string[] = [
  'LANDING_SLUG_INVALIDO',
  'LANDING_SLUG_INDISPONIVEL',
  'LANDING_SLUG_NAO_EDITAVEL',
];

const SEGUNDOS_HORA = 3_600;

/**
 * Tempo até o vencimento, para prazos de até 72 h e além: `172800` -> `"48:00:00"`
 * (horas, minutos e segundos).
 */
export function formatarTempoRestante(segundos: number): string {
  const horas = Math.floor(segundos / SEGUNDOS_HORA);
  const minutos = Math.floor((segundos % SEGUNDOS_HORA) / 60);
  const resto = segundos % 60;
  return [horas, minutos, resto].map((parte) => String(parte).padStart(2, '0')).join(':');
}

/** `24` -> `"24 horas"`. */
export function formatarPrazo(prazoHoras: number): string {
  return `${prazoHoras} horas`;
}
