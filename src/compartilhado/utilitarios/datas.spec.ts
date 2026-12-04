import { describe, expect, it } from 'vitest';
import { formatarData, formatarDataHora, formatarHora, formatarTempoRelativo } from './datas';

describe('datas em America/Sao_Paulo', () => {
  it('formata data e hora no fuso de São Paulo', () => {
    expect(formatarDataHora('2026-12-03T15:00:00Z')).toBe('03/12/2026, 12:00');
    expect(formatarData('2026-12-04T01:30:00Z')).toBe('03/12/2026');
    expect(formatarHora('2026-12-03T15:05:00Z')).toBe('12:05');
  });
});

describe('formatarTempoRelativo', () => {
  const agora = new Date('2026-12-03T15:00:00Z');

  it.each([
    ['2026-12-03T14:59:40Z', 'agora'],
    ['2026-12-03T14:55:00Z', 'há 5 minutos'],
    ['2026-12-03T13:00:00Z', 'há 2 horas'],
    ['2026-12-02T15:00:00Z', 'ontem'],
    ['2026-11-01T15:00:00Z', '01/11/2026'],
  ])('%s -> %s', (iso, esperado) => {
    expect(formatarTempoRelativo(iso, agora)).toBe(esperado);
  });

  it('usa o relógio atual por padrão', () => {
    expect(formatarTempoRelativo(new Date().toISOString())).toBe('agora');
  });
});
