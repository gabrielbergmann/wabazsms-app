/**
 * CPF e CNPJ (RF-AUT-02: só dígitos verificadores; DP-10). Aceita o CNPJ alfanumérico da
 * Receita (12 posições com letras e números + 2 dígitos verificadores), spec 001, ADR-010.
 */

/** Mensagem do campo de CPF ou CNPJ com dígitos verificadores errados (formularios-erros). */
export const MENSAGEM_DOCUMENTO_INVALIDO = 'Confira o CPF ou CNPJ: os dígitos não batem.';

/** Mantém só letras e números, em maiúsculas: "12.abc.345/01de-35" -> "12ABC34501DE35". */
export function normalizarDocumento(texto: string): string {
  return texto.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
}

function digitoVerificador(base: string, pesos: readonly number[]): number {
  let soma = 0;
  for (const [indice, peso] of pesos.entries()) {
    // Valor do caractere: código ASCII - 48 (0-9 -> 0-9, A-Z -> 17-42).
    soma += (base.charCodeAt(indice) - 48) * peso;
  }
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

const PESOS_CPF_1 = [10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CPF_2 = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

export function cpfValido(texto: string): boolean {
  const cpf = texto.replace(/\D/g, '');
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const primeiro = digitoVerificador(cpf.slice(0, 9), PESOS_CPF_1);
  const segundo = digitoVerificador(cpf.slice(0, 10), PESOS_CPF_2);
  return cpf.endsWith(`${primeiro}${segundo}`);
}

export function cnpjValido(texto: string): boolean {
  const cnpj = normalizarDocumento(texto);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const primeiro = digitoVerificador(cnpj.slice(0, 12), PESOS_CNPJ_1);
  const segundo = digitoVerificador(cnpj.slice(0, 13), PESOS_CNPJ_2);
  return cnpj.endsWith(`${primeiro}${segundo}`);
}

/** CPF (11 dígitos) ou CNPJ (14 posições, numérico ou alfanumérico). */
export function documentoValido(texto: string): boolean {
  const documento = normalizarDocumento(texto);
  if (documento.length === 11) return cpfValido(documento);
  if (documento.length === 14) return cnpjValido(documento);
  return false;
}

/**
 * Máscara progressiva para digitação: até 11 dígitos numéricos usa CPF
 * (000.000.000-00); acima disso ou com letra, CNPJ (00.000.000/0000-00).
 */
export function mascararDocumento(texto: string): string {
  const valor = normalizarDocumento(texto).slice(0, 14);
  const ehCpf = valor.length <= 11 && /^\d*$/.test(valor);
  const grupos = ehCpf
    ? [
        [0, 3, ''],
        [3, 6, '.'],
        [6, 9, '.'],
        [9, 11, '-'],
      ]
    : [
        [0, 2, ''],
        [2, 5, '.'],
        [5, 8, '.'],
        [8, 12, '/'],
        [12, 14, '-'],
      ];
  let resultado = '';
  for (const [inicio, fim, separador] of grupos as [number, number, string][]) {
    const parte = valor.slice(inicio, fim);
    if (parte === '') break;
    resultado += separador + parte;
  }
  return resultado;
}
