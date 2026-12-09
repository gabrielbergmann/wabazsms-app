import { describe, expect, it } from 'vitest';
import { caminhoInterno, caminhoSeguro, urlExternaSegura } from './caminho-seguro';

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

describe('caminhoInterno', () => {
  it('devolve o próprio caminho interno', () => {
    expect(caminhoInterno('/pedidos/abc')).toBe('/pedidos/abc');
  });

  it.each([null, undefined, '', '//site.com', 'https://site.com', '/\\site.com'])(
    'recusa %s',
    (valor) => {
      expect(caminhoInterno(valor)).toBeNull();
    },
  );
});

describe('urlExternaSegura', () => {
  it('aceita https e, sem exigir https, também http', () => {
    expect(urlExternaSegura('https://pague.test/x')).toBe('https://pague.test/x');
    expect(urlExternaSegura('http://localhost:5180/termos')).toBe('http://localhost:5180/termos');
    expect(urlExternaSegura('https://pague.test/x', { exigirHttps: true })).toBe(
      'https://pague.test/x',
    );
  });

  it.each([
    [null, false],
    [undefined, false],
    ['http://pague.test/x', true],
    ['javascript:alert(1)', false],
    ['data:text/html,oi', false],
    ['/termos', false],
    ['nao e url', false],
  ])('recusa %s (exigir https: %s)', (url, exigirHttps) => {
    expect(urlExternaSegura(url, { exigirHttps })).toBeNull();
  });
});
