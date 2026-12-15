import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvisoSemEnvio, TEXTO_SEM_MOTIVO, TITULO_SEM_ENVIO } from './aviso-sem-envio';

const MOTIVO = { entidade: 'WABA', codigo: 999001, descricao: 'Motivo um.', solucao: 'Faça isto.' };

describe('AvisoSemEnvio', () => {
  it('mostra cada motivo da Meta com a solução', () => {
    render(
      <AvisoSemEnvio
        waba={{
          saude: 'BLOCKED',
          motivosSaude: [MOTIVO, { ...MOTIVO, descricao: 'Motivo dois.', solucao: null }],
        }}
      >
        <p>Complemento</p>
      </AvisoSemEnvio>,
    );
    expect(screen.getByText(TITULO_SEM_ENVIO)).toBeInTheDocument();
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Motivo um. Faça isto.',
      'Motivo dois.',
    ]);
    expect(screen.getByText('Complemento')).toBeInTheDocument();
  });

  it('sem motivo, orienta a abrir o Gerenciador do WhatsApp', () => {
    render(<AvisoSemEnvio waba={{ saude: 'BLOCKED', motivosSaude: [] }} />);
    expect(screen.getByText(TEXTO_SEM_MOTIVO)).toBeInTheDocument();
  });

  it.each(['AVAILABLE', 'LIMITED', null])('com saúde %s não mostra nada', (saude) => {
    const { container } = render(<AvisoSemEnvio waba={{ saude, motivosSaude: [MOTIVO] }} />);
    expect(container).toBeEmptyDOMElement();
  });
});
