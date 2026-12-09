import { z } from 'zod';

/** Motivo de bloqueio, desbloqueio, retirada, ajuste e estorno: 10 a 500 caracteres (ADR-016 da spec 010 da API). */
export const MOTIVO_MINIMO = 10;
export const MOTIVO_MAXIMO = 500;

export const MENSAGEM_MOTIVO = `Escreva o motivo com ${MOTIVO_MINIMO} a ${MOTIVO_MAXIMO} caracteres.`;

export const esquemaMotivo = z
  .string()
  .trim()
  .min(MOTIVO_MINIMO, MENSAGEM_MOTIVO)
  .max(MOTIVO_MAXIMO, MENSAGEM_MOTIVO);

/** Mensagem do motivo, ou `undefined` se ele vale. */
export function erroDoMotivo(motivo: string): string | undefined {
  const resultado = esquemaMotivo.safeParse(motivo);
  return resultado.success ? undefined : resultado.error.issues[0]?.message;
}
