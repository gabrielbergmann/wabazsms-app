import { createHmac } from 'node:crypto';

const ALFABETO_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function decodificarBase32(texto: string): Buffer {
  const limpo = texto.replace(/[\s=]/g, '').toUpperCase();
  let bits = '';
  for (const caractere of limpo) {
    const valor = ALFABETO_BASE32.indexOf(caractere);
    if (valor < 0) throw new Error('Segredo base32 inválido.');
    bits += valor.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let indice = 0; indice + 8 <= bits.length; indice += 8) {
    bytes.push(Number.parseInt(bits.slice(indice, indice + 8), 2));
  }
  return Buffer.from(bytes);
}

/** TOTP (RFC 6238): SHA-1, passo de 30 s, 6 dígitos, a partir do segredo mostrado na tela. */
export function gerarTotp(segredoBase32: string, instante = Date.now()): string {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(Math.floor(instante / 1000 / 30)));
  const hmac = createHmac('sha1', decodificarBase32(segredoBase32)).update(contador).digest();
  const deslocamento = (hmac.at(-1) ?? 0) & 0x0f;
  const binario = hmac.readUInt32BE(deslocamento) & 0x7fffffff;
  return String(binario % 1_000_000).padStart(6, '0');
}
