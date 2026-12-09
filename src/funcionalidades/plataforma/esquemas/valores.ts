import { z } from 'zod';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

/**
 * Faixa de preço de nível e de landing: 100 a 100 000 centavos (ADR-013 da spec 010 da API;
 * o OpenAPI não publica o limite). A API continua decidindo (`PLATAFORMA_PRECO_INVALIDO`).
 */
export const PRECO_MINIMO_CENTAVOS = 100;
export const PRECO_MAXIMO_CENTAVOS = 100_000;

export const MENSAGEM_PRECO = `Informe um preço entre ${formatarDinheiro(PRECO_MINIMO_CENTAVOS)} e ${formatarDinheiro(PRECO_MAXIMO_CENTAVOS)}.`;

export const esquemaPreco = z
  .number({ error: MENSAGEM_PRECO })
  .int(MENSAGEM_PRECO)
  .min(PRECO_MINIMO_CENTAVOS, MENSAGEM_PRECO)
  .max(PRECO_MAXIMO_CENTAVOS, MENSAGEM_PRECO);

export const MENSAGEM_VALOR_AJUSTE = 'Informe um valor maior que zero.';

/** Valor do ajuste, sem sinal (o sinal vem de Crédito ou Débito). O teto é da API (RF22). */
export const esquemaValorAjuste = z
  .number({ error: MENSAGEM_VALOR_AJUSTE })
  .int(MENSAGEM_VALOR_AJUSTE)
  .positive(MENSAGEM_VALOR_AJUSTE);

/** Valor do estorno: de R$ 0,01 até o estornável (capturado menos o já estornado, RF28). */
export function criarEsquemaValorEstorno(maximoCentavos: number) {
  const mensagem = `Informe um valor entre ${formatarDinheiro(1)} e ${formatarDinheiro(maximoCentavos)}.`;
  return z.number({ error: mensagem }).int(mensagem).min(1, mensagem).max(maximoCentavos, mensagem);
}

/** Primeira mensagem de erro do valor, ou `undefined` se ele vale. */
export function erroDoValor(esquema: z.ZodType, valor: number | null): string | undefined {
  const resultado = esquema.safeParse(valor ?? undefined);
  return resultado.success ? undefined : resultado.error.issues[0]?.message;
}
