import { describe, expect, it } from 'vitest';
import {
  diaEmSaoPaulo,
  diasNoPeriodo,
  erroDoPeriodo,
  formatarData,
  formatarDataHora,
  formatarHora,
  formatarTempoRelativo,
  inicioDoDiaEmSaoPaulo,
  somarDias,
} from './datas';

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

describe('dias de calendário (filtros da API)', () => {
  it('diaEmSaoPaulo usa o dia de São Paulo, não o de UTC', () => {
    expect(diaEmSaoPaulo(new Date('2026-12-04T01:30:00Z'))).toBe('2026-12-03');
    expect(diaEmSaoPaulo(new Date('2026-12-04T03:00:00Z'))).toBe('2026-12-04');
    expect(diaEmSaoPaulo()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('somarDias atravessa meses e anos', () => {
    expect(somarDias('2026-12-03', -29)).toBe('2026-11-04');
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('diasNoPeriodo conta os dois extremos', () => {
    expect(diasNoPeriodo('2026-12-01', '2026-12-03')).toBe(3);
    expect(diasNoPeriodo('2026-11-04', '2026-12-03')).toBe(30);
    expect(diasNoPeriodo('2026-12-03', '2026-12-01')).toBe(-1);
  });
});

describe('erroDoPeriodo', () => {
  it('período invertido ou maior que 366 dias é erro', () => {
    expect(erroDoPeriodo('2026-12-03', '2026-12-01')).toBe(
      'A data inicial deve ser igual ou anterior à final.',
    );
    expect(erroDoPeriodo('2025-11-01', '2026-12-05')).toBe('Escolha um período de até 366 dias.');
    expect(erroDoPeriodo('2025-12-03', '2026-12-03')).toBeUndefined();
    expect(erroDoPeriodo('', '2026-12-03')).toBeUndefined();
  });
});

describe('inicioDoDiaEmSaoPaulo', () => {
  it('converte o dia de São Paulo no instante UTC da meia-noite local', () => {
    expect(inicioDoDiaEmSaoPaulo('2026-12-03')).toBe('2026-12-03T03:00:00.000Z');
    expect(inicioDoDiaEmSaoPaulo('2026-01-01')).toBe('2026-01-01T03:00:00.000Z');
  });
});
