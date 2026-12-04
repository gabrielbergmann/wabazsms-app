import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Botao, classesBotao } from './botao';

describe('Botao', () => {
  it('usa a variante secundária e o tipo button por padrão', () => {
    render(<Botao>Salvar</Botao>);
    const botao = screen.getByRole('button', { name: 'Salvar' });
    expect(botao).toHaveAttribute('type', 'button');
    expect(botao.className).toContain('bg-superficie');
  });

  it('aplica variante e tamanho', () => {
    render(
      <Botao variante="destaque" tamanho="lg" type="submit">
        Comprar
      </Botao>,
    );
    const botao = screen.getByRole('button', { name: 'Comprar' });
    expect(botao).toHaveAttribute('type', 'submit');
    expect(botao.className).toContain('bg-destaque');
    expect(botao.className).toContain('h-(--altura-botao-lg)');
  });

  it('bloqueia clique e marca ocupado enquanto carrega', async () => {
    const aoClicar = vi.fn();
    render(
      <Botao carregando onClick={aoClicar}>
        Enviar
      </Botao>,
    );
    const botao = screen.getByRole('button', { name: 'Enviar' });
    expect(botao).toBeDisabled();
    expect(botao).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(botao);
    expect(aoClicar).not.toHaveBeenCalled();
  });

  it('mostra o ícone e aceita só ícone com aria-label', () => {
    render(<Botao tamanho="icone" aria-label="Mais ações" icone={<svg data-testid="icone" />} />);
    expect(screen.getByRole('button', { name: 'Mais ações' })).toContainElement(
      screen.getByTestId('icone'),
    );
  });

  it('gera classes para link com cara de botão', () => {
    expect(classesBotao({ variante: 'primario', tamanho: 'sm' })).toContain('bg-texto');
  });
});
