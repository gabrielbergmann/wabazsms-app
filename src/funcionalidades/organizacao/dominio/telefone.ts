/*
 * Telefone da organização (spec 003 da API): a API grava em E.164 brasileiro
 * (`+5511988887777`, 10 ou 11 dígitos depois do +55). A tela mostra
 * `+55 (11) 98888-7777` e envia `null` quando o campo fica vazio (RF08 e RF09 da spec 005).
 */

const PREFIXO = '+55';

/** Dígitos nacionais (DDD + número): tira o 55 só quando o texto já vem com +55. */
function digitosNacionais(texto: string): string {
  const digitos = texto.replace(/\D/g, '');
  const nacionais = texto.trimStart().startsWith(PREFIXO) ? digitos.slice(2) : digitos;
  return nacionais.slice(0, 11);
}

/**
 * Máscara progressiva: "11988887777" -> "+55 (11) 98888-7777". O ")" e o "-" só entram
 * quando há dígito depois deles, para o apagar funcionar caractere a caractere.
 */
export function mascararTelefone(texto: string): string {
  const nacionais = digitosNacionais(texto);
  if (nacionais === '') return '';
  const ddd = nacionais.slice(0, 2);
  const numero = nacionais.slice(2);
  if (numero === '') return `${PREFIXO} (${ddd}`;
  // Fixo (8 dígitos) quebra em 4-4; celular (9 dígitos) em 5-4.
  const corte = numero.length > 8 ? 5 : 4;
  const fim = numero.length > corte ? `-${numero.slice(corte)}` : '';
  return `${PREFIXO} (${ddd}) ${numero.slice(0, corte)}${fim}`;
}

/** Vazio ou DDD + número com 10 ou 11 dígitos. */
export function telefoneValido(texto: string): boolean {
  const tamanho = digitosNacionais(texto).length;
  return tamanho === 0 || tamanho === 10 || tamanho === 11;
}

/** Valor para a API: `+55` + dígitos, ou `null` quando o campo está vazio. */
export function telefoneParaApi(texto: string): string | null {
  const nacionais = digitosNacionais(texto);
  return nacionais === '' ? null : `${PREFIXO}${nacionais}`;
}
