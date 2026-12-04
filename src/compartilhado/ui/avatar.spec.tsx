import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar, iniciais } from './avatar';

describe('Avatar', () => {
  it('calcula as iniciais', () => {
    expect(iniciais('Ana Souza')).toBe('AS');
    expect(iniciais('  ana  maria souza ')).toBe('AS');
    expect(iniciais('bruno')).toBe('B');
    expect(iniciais('')).toBe('');
  });

  it('é decorativo e tem variações', () => {
    const { rerender } = render(<Avatar nome="Ana Souza" />);
    expect(screen.getByText('AS')).toHaveAttribute('aria-hidden', 'true');
    rerender(<Avatar nome="Ana Souza" tamanho="lg" escuro />);
    expect(screen.getByText('AS').className).toContain('bg-avatar-escuro');
  });
});
