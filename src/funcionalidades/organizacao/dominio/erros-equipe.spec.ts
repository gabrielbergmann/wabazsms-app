import { describe, expect, it } from 'vitest';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { erroDoEmailConvite, estadoMudou } from './erros-equipe';

function erro(codigo: string) {
  return new ErroApi({ status: 409, codigo, detail: 'x', erros: [] });
}

describe('erros da equipe', () => {
  it('estadoMudou reconhece 404 e 409 de estado, e nada mais', () => {
    expect(estadoMudou(erro('ORGANIZACAO_MEMBRO_JA_ATIVO'))).toBe(true);
    expect(estadoMudou(erro('ORGANIZACAO_CONVITE_NAO_PENDENTE'))).toBe(true);
    expect(estadoMudou(erro('ORGANIZACAO_SEM_ADMIN_ATIVO'))).toBe(false);
    expect(estadoMudou(new Error('rede'))).toBe(false);
  });

  it('erroDoEmailConvite só para já membro e convite pendente', () => {
    expect(erroDoEmailConvite(erro('ORGANIZACAO_CONVITE_JA_MEMBRO'))).toBe(true);
    expect(erroDoEmailConvite(erro('ORGANIZACAO_CONVITE_PENDENTE_EXISTENTE'))).toBe(true);
    expect(erroDoEmailConvite(erro('ORGANIZACAO_LIMITE_CONVITES'))).toBe(false);
  });
});
