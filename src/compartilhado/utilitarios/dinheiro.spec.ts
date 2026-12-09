import { describe, expect, it } from 'vitest';
import {
  centavosParaTexto,
  formatarDinheiro,
  formatarDinheiroComSinal,
  mascararDinheiro,
  reaisParaCentavos,
} from './dinheiro';

describe('formatarDinheiro', () => {
  it('formata centavos inteiros em reais', () => {
    expect(formatarDinheiro(123456)).toBe('R$ 1.234,56');
    expect(formatarDinheiro(0)).toBe('R$ 0,00');
    expect(formatarDinheiro(5)).toBe('R$ 0,05');
  });

  it('formata valores negativos', () => {
    expect(formatarDinheiro(-1500)).toBe('-R$ 15,00');
  });
});

describe('formatarDinheiroComSinal', () => {
  it('escreve o sinal de entrada e de saída; zero fica sem sinal', () => {
    expect(formatarDinheiroComSinal(5000)).toBe('+ R$ 50,00');
    expect(formatarDinheiroComSinal(-1300)).toBe('\u2212 R$ 13,00');
    expect(formatarDinheiroComSinal(0)).toBe('R$ 0,00');
  });
});

describe('centavosParaTexto', () => {
  it('formata sem símbolo', () => {
    expect(centavosParaTexto(200000)).toBe('2.000,00');
  });
});

describe('reaisParaCentavos', () => {
  it.each([
    ['1.234,56', 123456],
    ['1234,5', 123450],
    ['10', 1000],
    ['R$ 2.000,00', 200000],
    ['0,01', 1],
  ])('converte %s em %i centavos', (texto, esperado) => {
    expect(reaisParaCentavos(texto)).toBe(esperado);
  });

  it.each(['', 'abc', '1,234', '1,2,3', ',50'])('recusa %s', (texto) => {
    expect(reaisParaCentavos(texto)).toBeNull();
  });
});

describe('mascararDinheiro', () => {
  it('trata os dígitos como centavos', () => {
    expect(mascararDinheiro('1')).toBe('0,01');
    expect(mascararDinheiro('123456')).toBe('1.234,56');
    expect(mascararDinheiro('R$ 0012,3a4')).toBe('12,34');
    expect(mascararDinheiro('')).toBe('');
  });
});
