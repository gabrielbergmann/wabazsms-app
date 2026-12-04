import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BarraSalvar } from './barra-salvar';

describe('BarraSalvar', () => {
  it('some quando não há alteração', () => {
    render(<BarraSalvar visivel={false} aoDescartar={vi.fn()} aoSalvar={vi.fn()} />);
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('descarta e salva', async () => {
    const aoDescartar = vi.fn();
    const aoSalvar = vi.fn();
    render(<BarraSalvar visivel aoDescartar={aoDescartar} aoSalvar={aoSalvar} />);
    expect(screen.getByRole('region', { name: 'Alterações não salvas' })).toHaveTextContent(
      'Você tem alterações não salvas.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(aoDescartar).toHaveBeenCalledOnce();
    expect(aoSalvar).toHaveBeenCalledOnce();
  });
});
