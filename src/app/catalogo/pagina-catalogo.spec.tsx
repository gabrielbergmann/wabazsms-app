import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Toaster } from '@/compartilhado/ui/toast';
import { renderizar } from '@/testes/renderizar';
import { PaginaCatalogo } from './pagina-catalogo';

describe('PaginaCatalogo', () => {
  it('mostra os componentes e seus estados interativos', async () => {
    const { usuario } = renderizar(
      <>
        <PaginaCatalogo />
        <Toaster />
      </>,
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catálogo de componentes' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Pedidos de exemplo' })).toBeInTheDocument();

    await usuario.click(screen.getByRole('button', { name: 'Abrir modal' }));
    const modal = await screen.findByRole('dialog', { name: 'Convidar membro' });
    await usuario.click(within(modal).getByRole('button', { name: 'Cancelar' }));

    await usuario.click(screen.getByRole('button', { name: 'Confirmar compra' }));
    const confirmacao = await screen.findByRole('dialog', { name: 'Confirmar compra' });
    await usuario.click(within(confirmacao).getByRole('button', { name: 'Comprar por R$ 13,00' }));
    expect(await screen.findAllByText('Pedido criado')).toHaveLength(2);

    await usuario.click(screen.getByRole('button', { name: 'Abrir gaveta' }));
    const gaveta = await screen.findByRole('dialog', { name: 'Detalhe do pedido' });
    await usuario.click(within(gaveta).getAllByRole('button', { name: 'Fechar' })[0]!);

    for (const nome of ['Toast de sucesso', 'Toast de erro', 'Toast de informação']) {
      await usuario.click(screen.getByRole('button', { name: nome }));
    }
    expect(screen.getByText('Recarga confirmada')).toBeInTheDocument();

    await usuario.click(screen.getByRole('cell', { name: '+55 11 91234-5678' }));
    expect(await screen.findByText('Pedido 0193a1')).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: /Criado em/ }));
    await usuario.click(screen.getByRole('button', { name: 'Página 2' }));
    await usuario.click(screen.getByRole('button', { name: /Em andamento/ }));
    await usuario.type(screen.getByRole('searchbox', { name: 'Buscar pedidos' }), '11');

    await usuario.click(screen.getByRole('button', { name: 'Ações do pedido' }));
    await usuario.click(await screen.findByRole('menuitem', { name: 'Ver detalhes' }));
    for (const item of ['Copiar número', 'Cancelar pedido']) {
      await usuario.click(screen.getByRole('button', { name: 'Ações do pedido' }));
      await usuario.click(await screen.findByRole('menuitem', { name: item }));
    }

    await usuario.click(screen.getByRole('switch', { name: 'Avisar por e-mail' }));
    await usuario.click(screen.getByRole('checkbox', { name: 'Li e aceito os termos de uso' }));
    await usuario.click(screen.getByRole('radio', { name: /Intermediário/ }));
    await usuario.type(screen.getByLabelText('CPF ou CNPJ'), '11222333000181');
    expect(screen.getByLabelText('CPF ou CNPJ')).toHaveValue('11.222.333/0001-81');
    await usuario.type(screen.getByLabelText('Valor da recarga'), '0');
    await usuario.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(screen.queryByRole('region', { name: 'Alterações não salvas' })).toBeNull();
  });
});
