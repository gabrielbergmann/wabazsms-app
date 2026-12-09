import { describe, expect, it } from 'vitest';
import {
  formatarPrazo,
  formatarTempoRestante,
  podeEditar,
  podeExcluir,
  podeRenovar,
} from './regras-landing';

const AGORA = Date.parse('2026-12-08T12:00:00.000Z');

describe('regras da landing', () => {
  it('não edita retirada nem apagada (RF16)', () => {
    expect(podeEditar('RASCUNHO')).toBe(true);
    expect(podeEditar('PUBLICADA')).toBe(true);
    expect(podeEditar('VENCIDA')).toBe(true);
    expect(podeEditar('RETIRADA')).toBe(false);
    expect(podeEditar('APAGADA')).toBe(false);
  });

  it('só exclui rascunho e vencida (RF03, ADR-007)', () => {
    expect(podeExcluir('RASCUNHO')).toBe(true);
    expect(podeExcluir('VENCIDA')).toBe(true);
    expect(podeExcluir('PUBLICADA')).toBe(false);
    expect(podeExcluir('RETIRADA')).toBe(false);
  });

  it('renova publicada e vencida dentro da janela (RF29)', () => {
    expect(podeRenovar({ status: 'PUBLICADA', renovavelAte: null }, AGORA)).toBe(true);
    expect(
      podeRenovar({ status: 'VENCIDA', renovavelAte: '2026-12-10T12:00:00.000Z' }, AGORA),
    ).toBe(true);
    expect(
      podeRenovar({ status: 'VENCIDA', renovavelAte: '2026-12-08T11:59:59.000Z' }, AGORA),
    ).toBe(false);
    expect(podeRenovar({ status: 'VENCIDA', renovavelAte: null }, AGORA)).toBe(false);
    expect(podeRenovar({ status: 'RASCUNHO', renovavelAte: null }, AGORA)).toBe(false);
    expect(podeRenovar({ status: 'PUBLICADA', renovavelAte: null })).toBe(true);
  });

  it('formata o tempo restante em horas e o prazo', () => {
    expect(formatarTempoRestante(172_800)).toBe('48:00:00');
    expect(formatarTempoRestante(3_725)).toBe('01:02:05');
    expect(formatarTempoRestante(0)).toBe('00:00:00');
    expect(formatarPrazo(24)).toBe('24 horas');
  });
});
