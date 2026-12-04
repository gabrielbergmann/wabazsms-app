import { describe, expect, it } from 'vitest';
import { sessaoDeTeste } from '@/testes/renderizar';
import {
  organizacaoAtivaBloqueada,
  organizacaoExigeSegundoFator,
  situacaoConvite,
  statusMembro,
  statusOrganizacao,
} from './organizacao';
import { descricaoPerfil, PERFIS_ORGANIZACAO, rotuloPerfil } from './perfis';

describe('domínio da organização', () => {
  it('lê exigeSegundoFator da organização ativa', () => {
    expect(organizacaoExigeSegundoFator(undefined)).toBe(false);
    expect(organizacaoExigeSegundoFator(sessaoDeTeste({ organizacaoAtiva: null }))).toBe(false);
    expect(organizacaoExigeSegundoFator(sessaoDeTeste())).toBe(false);
    expect(organizacaoExigeSegundoFator(sessaoDeTeste({}, { exigeSegundoFator: true }))).toBe(true);
  });

  it('diz se a organização ativa está bloqueada pelo item de organizacoes', () => {
    expect(organizacaoAtivaBloqueada(undefined)).toBe(false);
    expect(organizacaoAtivaBloqueada(sessaoDeTeste({ organizacaoAtiva: null }))).toBe(false);
    const sessao = sessaoDeTeste();
    expect(organizacaoAtivaBloqueada(sessao)).toBe(false);
    const bloqueada = sessaoDeTeste({
      organizacoes: sessao.organizacoes.map((item) =>
        item.id === sessao.organizacaoAtiva?.id ? { ...item, status: 'BLOQUEADA' } : item,
      ),
    });
    expect(organizacaoAtivaBloqueada(bloqueada)).toBe(true);
  });

  it('tem rótulo para cada status e perfil', () => {
    expect(statusOrganizacao.BLOQUEADA).toEqual({ rotulo: 'Bloqueada', tom: 'erro' });
    expect(statusMembro.DESATIVADO.rotulo).toBe('Desativado');
    expect(situacaoConvite.PENDENTE).toEqual({ rotulo: 'Convite pendente', tom: 'alerta' });
    expect(PERFIS_ORGANIZACAO.map((perfil) => rotuloPerfil[perfil])).toEqual([
      'Administrador',
      'Operador',
      'Financeiro',
    ]);
    expect(descricaoPerfil.OPERADOR).toBe('Cria e acompanha pedidos, sem acesso financeiro.');
  });
});
