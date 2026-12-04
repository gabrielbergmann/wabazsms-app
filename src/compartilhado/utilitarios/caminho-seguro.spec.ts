import { describe, expect, it } from 'vitest';
import { caminhoSeguro } from './caminho-seguro';

describe('caminhoSeguro', () => {
  it('aceita caminho interno', () => {
    expect(caminhoSeguro('/pedidos?pagina=2')).toBe('/pedidos?pagina=2');
  });

  it.each([null, undefined, '', 'https://golpe.com', '//golpe.com', '/\\golpe.com', 'pedidos'])(
    'troca %s por /',
    (valor) => {
      expect(caminhoSeguro(valor)).toBe('/');
    },
  );
});
