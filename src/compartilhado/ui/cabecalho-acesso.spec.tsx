import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CabecalhoAcesso } from './cabecalho-acesso';

describe('CabecalhoAcesso', () => {
  it('mostra o título e a descrição, sem tirar o foco de onde estava', () => {
    render(<CabecalhoAcesso titulo="Entrar" descricao="Use seu e-mail." />);
    expect(screen.getByRole('heading', { level: 1, name: 'Entrar' })).not.toHaveFocus();
    expect(screen.getByText('Use seu e-mail.')).toBeInTheDocument();
    expect(document.title).toBe('Entrar · WabazSMS');
  });

  it('com `focar`, o título recebe o foco ao abrir', () => {
    render(<CabecalhoAcesso titulo="Conectar a extensão" focar />);
    expect(screen.getByRole('heading', { name: 'Conectar a extensão' })).toHaveFocus();
  });
});
