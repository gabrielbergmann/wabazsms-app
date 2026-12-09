import { z } from 'zod';
import type { CotacaoDolarEntrada } from '@/compartilhado/api/gerado/modelos';
import { diaEmSaoPaulo } from '@/compartilhado/utilitarios/datas';

/**
 * Cotação do dólar (RF17, ADR-004): entre 1 e 20, com até 4 casas, digitada com vírgula e
 * enviada como texto com ponto (`"5.4321"`); a data de referência não pode ser futura
 * (ADR-015 da spec 010 da API).
 */
export const COTACAO_MINIMA = 1;
export const COTACAO_MAXIMA = 20;
export const CASAS_COTACAO = 4;

export const MENSAGEM_COTACAO_FORMATO = 'Use números com vírgula, como 5,4321.';
export const MENSAGEM_COTACAO_CASAS = `Use no máximo ${CASAS_COTACAO} casas decimais.`;
export const MENSAGEM_COTACAO_FAIXA = `Informe uma cotação entre ${COTACAO_MINIMA} e ${COTACAO_MAXIMA}.`;
export const MENSAGEM_REFERENCIA = 'Informe a data de referência, até hoje.';

const FORMATO = /^\d+(,\d+)?$/;
const DIA = /^\d{4}-\d{2}-\d{2}$/;

const esquemaValor = z
  .string()
  .trim()
  .regex(FORMATO, MENSAGEM_COTACAO_FORMATO)
  .refine((texto) => (texto.split(',')[1]?.length ?? 0) <= CASAS_COTACAO, MENSAGEM_COTACAO_CASAS)
  .refine((texto) => {
    const numero = Number(texto.replace(',', '.'));
    return numero >= COTACAO_MINIMA && numero <= COTACAO_MAXIMA;
  }, MENSAGEM_COTACAO_FAIXA);

export function criarEsquemaCotacao(hoje: string = diaEmSaoPaulo()) {
  return z.object({
    valor: esquemaValor,
    referenciaEm: z
      .string()
      .regex(DIA, MENSAGEM_REFERENCIA)
      .refine((dia) => dia <= hoje, MENSAGEM_REFERENCIA),
  });
}

export type ValoresCotacao = z.infer<ReturnType<typeof criarEsquemaCotacao>>;

/** "5,4321" -> `{ valor: "5.4321", referenciaEm }`, o corpo de `PUT /v1/plataforma/cotacao-dolar`. */
export function corpoCotacao(valores: ValoresCotacao): CotacaoDolarEntrada {
  return { valor: valores.valor.trim().replace(',', '.'), referenciaEm: valores.referenciaEm };
}

/** "5.432100" -> "5,4321" (exibição em pt-BR, sem zeros à direita). */
export function formatarCotacao(valor: string): string {
  const [inteiro = '', decimal = ''] = valor.split('.');
  const casas = decimal.replace(/0+$/, '');
  return casas === '' ? inteiro : `${inteiro},${casas}`;
}
