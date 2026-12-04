import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Aviso } from './aviso';

describe('Aviso', () => {
  it('erro é lido na hora e mostra o código de rastreio com copiar', async () => {
    const usuario = userEvent.setup();
    render(
      <Aviso tom="erro" titulo="Falhou" codigoRastreio="abc123">
        Não foi possível concluir.
      </Aviso>,
    );
    const alerta = screen.getByRole('alert');
    expect(alerta).toHaveTextContent('Falhou');
    expect(alerta).toHaveTextContent('Código de rastreio: abc123');
    await usuario.click(screen.getByRole('button', { name: 'Copiar código de rastreio' }));
    await expect(navigator.clipboard.readText()).resolves.toBe('abc123');
  });

  it.each(['alerta', 'info', 'sucesso'] as const)('tom %s usa role status', (tom) => {
    render(
      <Aviso tom={tom} acao={<button type="button">Ok</button>}>
        Mensagem
      </Aviso>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Mensagem');
  });
});
