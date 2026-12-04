import { describe, expect, it } from 'vitest';
import { comVoltar } from './voltar';

describe('comVoltar', () => {
  it('acrescenta o voltar interno codificado', () => {
    expect(comVoltar('/entrar', '/pedidos?pagina=2')).toBe(
      '/entrar?voltar=%2Fpedidos%3Fpagina%3D2',
    );
    expect(comVoltar('/cadastro?convite=x', '/carteira')).toBe(
      '/cadastro?convite=x&voltar=%2Fcarteira',
    );
  });

  it('ignora voltar vazio, raiz ou externo', () => {
    expect(comVoltar('/entrar', null)).toBe('/entrar');
    expect(comVoltar('/entrar', '/')).toBe('/entrar');
    expect(comVoltar('/entrar', 'https://mal.example')).toBe('/entrar');
    expect(comVoltar('/entrar', '//mal.example')).toBe('/entrar');
  });
});
