/*
 * Número do pedido (spec 003 do app): a API manda em E.164 brasileiro (`+5511988427310`).
 * Só exibição; o valor copiado e enviado continua o da API.
 */
const E164_BRASIL = /^\+55(\d{2})(\d{4,5})(\d{4})$/;

/** `+5511988427310` -> `+55 11 98842-7310`; fora do padrão, devolve como veio. */
export function formatarTelefone(e164: string): string {
  const partes = E164_BRASIL.exec(e164);
  if (partes === null) return e164;
  const [, ddd = '', inicio = '', fim = ''] = partes;
  return `+55 ${ddd} ${inicio}-${fim}`;
}
