import { describe, expect, it } from 'vitest';
import { formatarTelefone } from './telefone';

describe('formatarTelefone', () => {
  it.each([
    ['+5511988427310', '+55 11 98842-7310'],
    ['+551134567890', '+55 11 3456-7890'],
    ['11988427310', '11988427310'],
    ['+12025550123', '+12025550123'],
  ])('%s -> %s', (entrada, esperado) => {
    expect(formatarTelefone(entrada)).toBe(esperado);
  });
});
