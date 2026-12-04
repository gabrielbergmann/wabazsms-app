import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LinhaDoTempo } from './linha-do-tempo';

describe('LinhaDoTempo', () => {
  it('descreve o estado de cada etapa', () => {
    render(
      <LinhaDoTempo
        itens={[
          { id: '1', titulo: 'Pedido criado', horario: '11:55', estado: 'concluida' },
          {
            id: '2',
            titulo: 'Aguardando código',
            descricao: 'Até 20 min',
            estado: 'atual',
            icone: <svg />,
          },
          { id: '3', titulo: 'Código recebido', estado: 'pendente' },
          { id: '4', titulo: 'Cancelado', estado: 'falha' },
        ]}
      />,
    );
    expect(screen.getByRole('list', { name: 'Andamento' })).toBeInTheDocument();
    expect(screen.getByText('Pedido criado')).toHaveTextContent('(concluída)');
    expect(screen.getByText('Aguardando código').closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(screen.getByText('Código recebido')).toHaveTextContent('(pendente)');
    expect(screen.getByText('Cancelado')).toHaveTextContent('(com falha)');
    expect(screen.getByText('11:55')).toBeInTheDocument();
  });
});
