import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SimboloMarca } from './simbolo-marca';

describe('SimboloMarca', () => {
  it('desenha o chip de SIM com as cores dos tokens e é decorativo', () => {
    const { container } = render(<SimboloMarca />);
    const simbolo = container.querySelector('svg');
    expect(simbolo).toHaveAttribute('aria-hidden', 'true');
    expect(simbolo?.querySelector('path.fill-logo')).not.toBeNull();
    expect(simbolo?.querySelector('rect.fill-logo-chip')).not.toBeNull();
    expect(simbolo?.querySelector('path.stroke-logo-chip-linha')).not.toBeNull();
  });

  it('aceita classe extra para mudar o tamanho', () => {
    const { container } = render(<SimboloMarca className="size-10" />);
    expect(container.querySelector('svg')).toHaveClass('size-10');
  });
});
