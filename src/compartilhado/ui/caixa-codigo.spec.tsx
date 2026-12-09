import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CaixaCodigo } from './caixa-codigo';

describe('CaixaCodigo', () => {
  it('mostra o código e o botão de copiar', () => {
    render(<CaixaCodigo codigo="482913" />);
    expect(screen.getByText('482913')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument();
  });

  it('enquanto espera, mostra o aguardando sem botão', () => {
    render(<CaixaCodigo codigo={null} />);
    expect(screen.getByRole('status')).toHaveTextContent('Aguardando código…');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('aceita rótulo e texto próprios para copiar (número do pedido)', async () => {
    const usuario = userEvent.setup();
    const escrever = vi.spyOn(navigator.clipboard, 'writeText');
    render(
      <CaixaCodigo
        codigo="+55 11 98842-7310"
        rotulo="Número"
        rotuloCopiar="Copiar número"
        textoCopiar="+5511988427310"
      />,
    );
    await usuario.click(screen.getByRole('button', { name: 'Copiar número' }));
    expect(escrever).toHaveBeenCalledWith('+5511988427310');
  });

  it('a região viva já existe enquanto espera', () => {
    const { container } = render(<CaixaCodigo codigo={null} />);
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Código recebido');
  });

  it('compacto mostra texto longo em fonte de corpo, sem o espaçamento do código', () => {
    render(<CaixaCodigo compacto codigo="PIX-SIMULADO-1" rotulo="Pix Copia e Cola" />);
    const texto = screen.getByText('PIX-SIMULADO-1');
    expect(texto).toHaveClass('text-[12.5px]');
    expect(texto).not.toHaveClass('tracking-[0.14em]');
  });
});
