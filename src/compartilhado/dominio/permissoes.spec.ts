import { describe, expect, it } from 'vitest';
import { sessaoDeTeste } from '@/testes/renderizar';
import { perfisDaSessao, rotuloPerfil, somenteDaPlataforma } from './perfis';
import { ehDadosRota, temPermissao, temPermissaoApi } from './permissoes';

describe('permissões e perfis', () => {
  it('segue a tabela de rotas da spec 001 (DP-08)', () => {
    expect(temPermissao(['OPERADOR'], 'carteira')).toBe(false);
    expect(temPermissao(['FINANCEIRO'], 'carteira')).toBe(true);
    expect(temPermissao(['FINANCEIRO'], 'comprarNumero')).toBe(false);
    expect(temPermissao(['FINANCEIRO'], 'verPedidos')).toBe(true);
    expect(temPermissao(['OPERADOR'], 'integracoes')).toBe(true);
    expect(temPermissao(['FINANCEIRO'], 'integracoes')).toBe(false);
    expect(temPermissao(['SUPORTE'], 'plataforma')).toBe(true);
    expect(temPermissao(['ADMIN'], 'plataforma')).toBe(false);
    expect(temPermissao([], 'visaoGeral')).toBe(false);
    expect(temPermissao(['OPERADOR', 'SUPER_ADMIN'], 'plataforma')).toBe(true);
  });

  it('junta o perfil da organização e o da plataforma', () => {
    expect(perfisDaSessao(undefined)).toEqual([]);
    expect(perfisDaSessao(sessaoDeTeste())).toEqual(['ADMIN']);
    const cronn = sessaoDeTeste({ organizacaoAtiva: null });
    cronn.usuario.perfilPlataforma = 'SUPORTE';
    expect(perfisDaSessao(cronn)).toEqual(['SUPORTE']);
    expect(somenteDaPlataforma(cronn)).toBe(true);
    expect(somenteDaPlataforma(sessaoDeTeste())).toBe(false);
    expect(rotuloPerfil.SUPER_ADMIN).toBe('Super Admin');
  });

  it('habilita ações pelas permissões que a API devolve na sessão', () => {
    expect(temPermissaoApi(undefined, 'equipe:gerenciar')).toBe(false);
    expect(temPermissaoApi(sessaoDeTeste(), 'equipe:gerenciar')).toBe(true);
    const semDoisFatores = sessaoDeTeste({}, { permissoes: ['organizacao:ler'] });
    expect(temPermissaoApi(semDoisFatores, 'equipe:gerenciar')).toBe(false);
    const cronn = sessaoDeTeste({ organizacaoAtiva: null });
    expect(temPermissaoApi(cronn, 'plataforma:ler')).toBe(false);
    cronn.usuario.permissoesPlataforma = ['plataforma:ler'];
    expect(temPermissaoApi(cronn, 'plataforma:ler')).toBe(true);
    expect(temPermissaoApi(cronn, 'organizacao:ler')).toBe(false);
  });

  it('reconhece o handle das rotas', () => {
    expect(ehDadosRota({ titulo: 'Carteira', permissao: 'carteira' })).toBe(true);
    expect(ehDadosRota({ titulo: 1 })).toBe(false);
    expect(ehDadosRota(null)).toBe(false);
    expect(ehDadosRota('x')).toBe(false);
  });
});
