import { describe, expect, it } from 'vitest';
import { CHAVE_SITE_TURNSTILE_TESTE, lerConfiguracao } from './configuracao';

describe('lerConfiguracao', () => {
  it('usa a API local por padrão', () => {
    expect(lerConfiguracao({}).urlApi).toBe('http://localhost:3333');
    expect(lerConfiguracao({ VITE_API_URL: '' }).urlApi).toBe('http://localhost:3333');
  });

  it('remove a barra final', () => {
    expect(lerConfiguracao({ VITE_API_URL: 'https://api.sms.cronn.dev/' }).urlApi).toBe(
      'https://api.sms.cronn.dev',
    );
  });

  it('recusa endereço inválido', () => {
    expect(() => lerConfiguracao({ VITE_API_URL: 'ftp://x' })).toThrow();
  });

  it('chave do Turnstile: teste fora de produção, obrigatória em produção', () => {
    expect(lerConfiguracao({}).chaveSiteTurnstile).toBe(CHAVE_SITE_TURNSTILE_TESTE);
    expect(
      lerConfiguracao({ PROD: true, VITE_TURNSTILE_CHAVE_SITE: '0x4AAAAAAABBBBBBBB' })
        .chaveSiteTurnstile,
    ).toBe('0x4AAAAAAABBBBBBBB');
    expect(() => lerConfiguracao({ PROD: true })).toThrow(/obrigatória/);
    expect(() => lerConfiguracao({ PROD: true, VITE_TURNSTILE_CHAVE_SITE: '' })).toThrow();
    expect(() => lerConfiguracao({ VITE_TURNSTILE_CHAVE_SITE: '<script>' })).toThrow();
  });
});
