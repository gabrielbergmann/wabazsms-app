import { describe, expect, it } from 'vitest';
import { mascararTelefone, telefoneParaApi, telefoneValido } from './telefone';

describe('telefone da organização', () => {
  it('mascara enquanto digita e a partir do valor da API', () => {
    expect(mascararTelefone('')).toBe('');
    expect(mascararTelefone('1')).toBe('+55 (1');
    expect(mascararTelefone('11')).toBe('+55 (11');
    expect(mascararTelefone('119')).toBe('+55 (11) 9');
    expect(mascararTelefone('1133334444')).toBe('+55 (11) 3333-4444');
    expect(mascararTelefone('11988887777')).toBe('+55 (11) 98888-7777');
    expect(mascararTelefone('+5511988887777')).toBe('+55 (11) 98888-7777');
    expect(mascararTelefone('+55 (11) 98888-77771')).toBe('+55 (11) 98888-7777');
    // Apagar o último dígito depois do DDD tira o ")" junto.
    expect(mascararTelefone('+55 (11) ')).toBe('+55 (11');
    expect(mascararTelefone('+55 (')).toBe('');
  });

  it('valida 10 ou 11 dígitos depois do +55, ou vazio', () => {
    expect(telefoneValido('')).toBe(true);
    expect(telefoneValido('+55 (11) 3333-4444')).toBe(true);
    expect(telefoneValido('+55 (11) 98888-7777')).toBe(true);
    expect(telefoneValido('+55 (11) 9888')).toBe(false);
  });

  it('envia E.164 ou null', () => {
    expect(telefoneParaApi('')).toBeNull();
    expect(telefoneParaApi('+55 (11) 98888-7777')).toBe('+5511988887777');
  });
});
