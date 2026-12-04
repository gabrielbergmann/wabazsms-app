import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { caminhoModulos, QrCode } from './qr-code';

describe('QrCode', () => {
  it('desenha o código como imagem acessível, com um caminho só', () => {
    render(<QrCode valor="otpauth://totp/WabazSMS:ana@exemplo.com.br?secret=ABC" rotulo="QR" />);
    const imagem = screen.getByRole('img', { name: 'QR' });
    expect(imagem.getAttribute('width')).toBe('184');
    const caminhos = imagem.querySelectorAll('path');
    expect(caminhos).toHaveLength(1);
    expect(caminhos[0]?.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/);
  });

  it('respeita o tamanho pedido', () => {
    render(<QrCode valor="abc" rotulo="Código" tamanho={120} />);
    expect(screen.getByRole('img', { name: 'Código' }).getAttribute('height')).toBe('120');
  });

  it('caminhoModulos marca só os módulos escuros', () => {
    expect(
      caminhoModulos([
        [true, false],
        [false, true],
      ]),
    ).toBe('M0 0h1v1h-1zM1 1h1v1h-1z');
  });
});
