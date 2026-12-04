import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { AvisoErroApi } from './aviso-erro-api';

describe('AvisoErroApi', () => {
  it('sem erro não mostra nada', () => {
    const { container } = render(<AvisoErroApi erro={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('mostra o detail e o código de rastreio, e foca quando pedido', () => {
    const erro = new ErroApi({
      status: 403,
      codigo: 'X',
      detail: 'Conta bloqueada.',
      rastreio: 'r-1',
    });
    render(<AvisoErroApi erro={erro} focar />);
    expect(screen.getByRole('alert')).toHaveTextContent('Conta bloqueada.');
    expect(screen.getByRole('alert')).toHaveTextContent('r-1');
    expect(screen.getByRole('alert').parentElement).toHaveFocus();
  });

  it('erro desconhecido vira a mensagem padrão', () => {
    render(<AvisoErroApi erro={new Error('técnico')} />);
    expect(screen.getByRole('alert')).toHaveTextContent(MENSAGEM_ERRO_INESPERADO);
  });
});
