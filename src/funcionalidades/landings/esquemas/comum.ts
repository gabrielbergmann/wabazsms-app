import { z } from 'zod';
import { AtualizarLandingBody } from '@/compartilhado/api/gerado/zod/landings/landings.zod';

/** Esquemas gerados de cada seção do `PATCH /v1/landings/{id}` (ADR-010 do produto). */
export const secoesGeradas = AtualizarLandingBody.shape.dados.unwrap().shape;

/**
 * Campo de texto opcional do formulário: tira os espaços das pontas e aceita vazio (= não
 * informado) ou o que o esquema gerado aceita.
 */
export function textoOpcional(esquema: z.ZodType<string, string>) {
  return z
    .string()
    .trim()
    .pipe(z.union([z.literal(''), esquema]));
}

/** Campo só de dígitos (telefone, CNPJ): a máscara digitada sai antes de validar. */
export function digitosOpcional(esquema: z.ZodType<string, string>) {
  return z
    .string()
    .transform((texto) => texto.replace(/\D/g, ''))
    .pipe(z.union([z.literal(''), esquema]));
}

/** Objeto sem as chaves de texto vazio (a seção vai inteira no `PATCH`; vazio = sem valor). */
export function semVazios<Valores extends Record<string, string>>(
  valores: Valores,
): Partial<Valores> {
  return Object.fromEntries(
    Object.entries(valores).filter(([, valor]) => valor !== ''),
  ) as Partial<Valores>;
}
