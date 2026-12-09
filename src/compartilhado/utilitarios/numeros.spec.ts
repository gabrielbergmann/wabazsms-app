import { describe, expect, it } from 'vitest';
import {
  formatarDuracao,
  formatarMoedaEstrangeira,
  formatarPercentual,
  formatarPontosBase,
  formatarQuantidade,
} from './numeros';

describe('números', () => {
  it('formata pontos-base com duas casas', () => {
    expect(formatarPontosBase(5088)).toBe('50,88%');
    expect(formatarPontosBase(-150)).toBe('-1,50%');
    expect(formatarPontosBase(0)).toBe('0,00%');
  });

  it('formata percentual com uma casa e quantidade com milhar', () => {
    expect(formatarPercentual(88)).toBe('88,0%');
    expect(formatarQuantidade(1100)).toBe('1.100');
  });

  it('formata duração curta em segundos, minutos e horas', () => {
    expect(formatarDuracao(45)).toBe('45 s');
    expect(formatarDuracao(72)).toBe('1 min 12 s');
    expect(formatarDuracao(120)).toBe('2 min');
    expect(formatarDuracao(3600)).toBe('1 h');
    expect(formatarDuracao(3900)).toBe('1 h 5 min');
    expect(formatarDuracao(-3)).toBe('0 s');
  });

  it('formata outra moeda com o código na frente', () => {
    expect(formatarMoedaEstrangeira(2500, 'USD')).toBe('USD 25,00');
    expect(formatarMoedaEstrangeira(110, null)).toBe('1,10');
  });
});
