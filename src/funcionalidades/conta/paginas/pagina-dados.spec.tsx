import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { PaginaDados } from './pagina-dados';

function montar(sessao = sessaoDeTeste()) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaDados />, { caminho: '/conta', cliente });
}

describe('PaginaDados (RF29)', () => {
  it('mostra os dados da sessão sem campos editáveis', () => {
    montar();
    expect(screen.getAllByText('Ana Souza').length).toBeGreaterThan(0);
    expect(screen.getByText('Confirmado')).toBeInTheDocument();
    expect(screen.getAllByText('Senha')).toHaveLength(2);
    expect(screen.queryByText('Google')).toBeNull();
    const organizacoes = screen.getByRole('heading', { name: 'Organizações' }).closest('section')!;
    expect(within(organizacoes).getByText('Empresa Y')).toBeInTheDocument();
    expect(within(organizacoes).getByText('Operador')).toBeInTheDocument();
    expect(within(organizacoes).getAllByText('Ativa')).toHaveLength(2);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('link', { name: 'Redefinir senha' })).toHaveAttribute(
      'href',
      '/esqueci-senha',
    );
  });

  it('conta só do Google, com perfil de plataforma e sem organizações', () => {
    const sessao = sessaoDeTeste({ organizacaoAtiva: null, organizacoes: [] });
    sessao.usuario.temSenha = false;
    sessao.usuario.googleVinculado = true;
    sessao.usuario.emailConfirmado = false;
    sessao.usuario.perfilPlataforma = 'SUPORTE';
    montar(sessao);
    expect(screen.getByRole('link', { name: 'Criar senha' })).toBeInTheDocument();
    expect(screen.getByText('Google')).toBeInTheDocument();
    expect(screen.getByText('Não confirmado')).toBeInTheDocument();
    expect(screen.getByText('Suporte')).toBeInTheDocument();
    expect(
      screen.getByText('Você ainda não faz parte de nenhuma organização.'),
    ).toBeInTheDocument();
  });

  it('organização bloqueada aparece com o selo', () => {
    const sessao = sessaoDeTeste();
    sessao.organizacoes = [{ ...sessao.organizacoes[0]!, status: 'BLOQUEADA' }];
    montar(sessao);
    expect(screen.getByText('Bloqueada')).toBeInTheDocument();
  });
});
