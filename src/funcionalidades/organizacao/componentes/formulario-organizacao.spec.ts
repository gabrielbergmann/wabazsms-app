import { describe, expect, it } from 'vitest';
import type { Organizacao } from '@/compartilhado/api/gerado/modelos';
import { camposAlterados, valoresDaOrganizacao } from './formulario-organizacao';

const ORGANIZACAO: Organizacao = {
  id: '0193a1b2-0000-7000-8000-000000000001',
  nome: 'Empresa X',
  documento: { tipo: 'CNPJ', numero: '11222333000181' },
  emailContato: 'contato@empresa.com.br',
  telefone: null,
  status: 'ATIVA',
  criadoEm: '2026-11-01T12:00:00.000Z',
};

describe('camposAlterados (RF08, ADR-003)', () => {
  it('sem alteração (só a máscara) não envia nada', () => {
    expect(camposAlterados(valoresDaOrganizacao(ORGANIZACAO), ORGANIZACAO)).toEqual({});
  });

  it('envia só o que mudou: documento sem máscara e telefone com +55', () => {
    const valores = {
      ...valoresDaOrganizacao(ORGANIZACAO),
      documento: '529.982.247-25',
      emailContato: 'novo@empresa.com.br',
      telefone: '(11) 3333-4444',
    };
    expect(camposAlterados(valores, ORGANIZACAO)).toEqual({
      documento: '52998224725',
      emailContato: 'novo@empresa.com.br',
      telefone: '+551133334444',
    });
  });

  it('nome alterado vai sozinho', () => {
    const valores = { ...valoresDaOrganizacao(ORGANIZACAO), nome: 'Empresa Z' };
    expect(camposAlterados(valores, ORGANIZACAO)).toEqual({ nome: 'Empresa Z' });
  });
});
