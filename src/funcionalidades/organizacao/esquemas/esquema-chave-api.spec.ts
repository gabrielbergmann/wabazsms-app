import { describe, expect, it } from 'vitest';
import { corpoChaveApi, esquemaChaveApi, linhasDeIps } from './esquema-chave-api';

describe('esquema da chave de API (RF22)', () => {
  it('separa os IPs por linha, sem linhas vazias', () => {
    expect(linhasDeIps(' 203.0.113.10 \n\n198.51.100.0/24\n')).toEqual([
      '203.0.113.10',
      '198.51.100.0/24',
    ]);
  });

  it('exige nome de 2 a 80 e ao menos um escopo', () => {
    expect(esquemaChaveApi.safeParse({ nome: 'A', escopos: [], ips: '' }).success).toBe(false);
    expect(
      esquemaChaveApi.safeParse({ nome: 'WABAZ', escopos: ['PEDIDOS_LER'], ips: '' }).success,
    ).toBe(true);
  });

  it('recusa mais de 20 IPs ou IP com mais de 64 caracteres', () => {
    const vinteUm = Array.from({ length: 21 }, (_, i) => `10.0.0.${String(i)}`).join('\n');
    const base = { nome: 'WABAZ', escopos: ['PEDIDOS_LER'] as const };
    expect(
      esquemaChaveApi.safeParse({ ...base, escopos: [...base.escopos], ips: vinteUm }).success,
    ).toBe(false);
    expect(
      esquemaChaveApi.safeParse({ ...base, escopos: [...base.escopos], ips: 'a'.repeat(65) })
        .success,
    ).toBe(false);
  });

  it('omite ipsPermitidos quando o campo fica vazio', () => {
    expect(corpoChaveApi({ nome: 'WABAZ', escopos: ['CARTEIRA_LER'], ips: ' \n ' })).toEqual({
      nome: 'WABAZ',
      escopos: ['CARTEIRA_LER'],
    });
    expect(
      corpoChaveApi({ nome: 'WABAZ', escopos: ['CARTEIRA_LER'], ips: '203.0.113.10' }),
    ).toEqual({ nome: 'WABAZ', escopos: ['CARTEIRA_LER'], ipsPermitidos: ['203.0.113.10'] });
  });
});
