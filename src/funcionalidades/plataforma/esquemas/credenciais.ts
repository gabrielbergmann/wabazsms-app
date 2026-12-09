import { z } from 'zod';
import {
  gravarCredenciaisProvedorPlataformaBodyCredenciaisCredencialMax as CREDENCIAL_MAXIMA,
  gravarCredenciaisProvedorPlataformaBodyCredenciaisSegredoWebhookMax as SEGREDO_MAXIMO,
} from '@/compartilhado/api/gerado/zod/plataforma/plataforma.zod';
import type { CredenciaisProvedorEntrada } from '@/compartilhado/api/gerado/modelos';

export const MENSAGEM_CREDENCIAL = `Informe a credencial do provedor (até ${CREDENCIAL_MAXIMA} caracteres).`;
export const MENSAGEM_SEGREDO = `O segredo do webhook pode ter até ${SEGREDO_MAXIMO} caracteres.`;

/**
 * Formulário de credenciais (RF12, ADR-003): `credencial` obrigatória e `segredoWebhook`
 * opcional, com os limites do esquema gerado. Os campos nunca vêm preenchidos.
 */
export const esquemaCredenciais = z.object({
  credencial: z.string().min(1, MENSAGEM_CREDENCIAL).max(CREDENCIAL_MAXIMA, MENSAGEM_CREDENCIAL),
  segredoWebhook: z.string().max(SEGREDO_MAXIMO, MENSAGEM_SEGREDO),
});

export type ValoresCredenciais = z.infer<typeof esquemaCredenciais>;

export const VALORES_CREDENCIAIS_VAZIOS: ValoresCredenciais = {
  credencial: '',
  segredoWebhook: '',
};

/** Corpo do `PUT .../credenciais` só com os campos preenchidos. */
export function corpoCredenciais(valores: ValoresCredenciais): CredenciaisProvedorEntrada {
  return {
    credenciais: {
      credencial: valores.credencial,
      ...(valores.segredoWebhook !== '' && { segredoWebhook: valores.segredoWebhook }),
    },
  };
}
