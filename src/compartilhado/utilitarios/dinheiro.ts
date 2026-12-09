const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatadorSemSimbolo = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Centavos inteiros (contrato da API) para reais: 150000 -> "R$ 1.500,00". */
export function formatarDinheiro(centavos: number): string {
  // Intl usa espaço não separável entre "R$" e o número; trocamos por espaço comum.
  return formatador.format(centavos / 100).replace(/\u00a0/g, ' ');
}

/**
 * Efeito de um lançamento com o sinal escrito, não só por cor (RF22 da spec 004):
 * 5000 -> "+ R$ 50,00"; -1300 -> "− R$ 13,00" (sinal de menos); 0 -> "R$ 0,00".
 */
export function formatarDinheiroComSinal(centavos: number): string {
  if (centavos === 0) return formatarDinheiro(0);
  const sinal = centavos > 0 ? '+' : '\u2212';
  return `${sinal} ${formatarDinheiro(Math.abs(centavos))}`;
}

/** Centavos para o texto do campo de valor, sem símbolo: 123456 -> "1.234,56". */
export function centavosParaTexto(centavos: number): string {
  return formatadorSemSimbolo.format(centavos / 100);
}

/** "1.234,56" ou "1234,5" -> 123456. Sem ponto flutuante. Texto inválido -> null. */
export function reaisParaCentavos(texto: string): number | null {
  const limpo = texto.replace(/[^\d,]/g, '');
  if (limpo === '') return null;
  const partes = limpo.split(',');
  if (partes.length > 2) return null;
  const [inteiro = '', decimal = ''] = partes;
  if (!/^\d+$/.test(inteiro) || decimal.length > 2 || !/^\d*$/.test(decimal)) return null;
  return Number(inteiro) * 100 + Number(decimal.padEnd(2, '0'));
}

/**
 * Máscara de digitação do campo de dinheiro (estilo caixa eletrônico): os dígitos entram
 * pela direita como centavos. "123456" -> "1.234,56"; "" -> "".
 */
export function mascararDinheiro(texto: string): string {
  const digitos = texto.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (digitos === '') return '';
  return centavosParaTexto(Number(digitos));
}
