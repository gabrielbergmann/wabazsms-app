import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import {
  ID_ATOR,
  ID_AUDITORIA,
  ID_ORGANIZACAO,
  pagina,
  problema,
  registroAuditoriaDeTeste,
  sessaoPlataforma,
} from '@/testes/plataforma';
import { criarClienteTeste, renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { PaginaAuditoria } from './pagina-auditoria';

function simular(responder?: () => Response) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/plataforma/auditoria`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return (
        responder?.() ??
        HttpResponse.json(
          pagina([
            registroAuditoriaDeTeste(),
            registroAuditoriaDeTeste({
              id: '0193a3f2-9999-7000-8000-000000000002',
              acao: 'sistema.job',
              atorTipo: 'SISTEMA',
              atorId: null,
              recursoId: null,
              ip: null,
              rastreio: null,
            }),
          ]),
        )
      );
    }),
  );
  return buscas;
}

function montar(caminho = '/plataforma/auditoria') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoPlataforma());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [{ path: '/plataforma/auditoria', element: <PaginaAuditoria /> }],
  });
}

function url(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search);
}

describe('PaginaAuditoria', () => {
  it('filtrar por acao=carteira.ajuste_manual envia o filtro e abre a Gaveta (RF33)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Registros de auditoria' });

    await usuario.type(screen.getByRole('textbox', { name: 'Ação' }), 'carteira.ajuste_manual');
    await vi.waitFor(() => {
      expect(url(roteador).get('acao')).toBe('carteira.ajuste_manual');
    });
    await vi.waitFor(() => {
      expect(buscas.at(-1)!.get('acao')).toBe('carteira.ajuste_manual');
    });

    const tabela = await screen.findByRole('table', { name: 'Registros de auditoria' });
    await usuario.click(within(tabela).getAllByText('carteira.ajuste_manual')[0]!);
    const gaveta = await screen.findByRole('dialog', { name: 'Registro de auditoria' });
    expect(within(gaveta).getByText(ID_AUDITORIA)).toBeVisible();
    expect(within(gaveta).getByText('203.0.113.10')).toBeVisible();
    expect(within(gaveta).getByText('r-auditoria')).toBeVisible();
    expect(within(gaveta).getByText(/"motivo": "Crédito de cortesia combinado"/)).toBeVisible();

    await usuario.click(within(gaveta).getByRole('button', { name: 'Fechar' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('organização, ator, tipo e id do recurso e período vão para a query (RF33)', async () => {
    const buscas = simular();
    montar(
      `/plataforma/auditoria?organizacaoId=${ID_ORGANIZACAO}&atorId=${ID_ATOR}&recursoTipo=carteira&recursoId=${ID_ORGANIZACAO}&de=2026-12-01&ate=2026-12-07`,
    );

    await screen.findByRole('table', { name: 'Registros de auditoria' });
    expect(Object.fromEntries(buscas[0]!)).toEqual({
      pagina: '1',
      tamanho: '20',
      organizacaoId: ID_ORGANIZACAO,
      atorId: ID_ATOR,
      recursoTipo: 'carteira',
      recursoId: ID_ORGANIZACAO,
      de: '2026-12-01',
      ate: '2026-12-07',
    });
    expect(screen.getByRole('textbox', { name: 'Ator (id)' })).toHaveValue(ID_ATOR);
  });

  it('digitar nos filtros de id vai para a URL', async () => {
    simular();
    const { usuario, roteador } = montar();
    await screen.findByRole('table', { name: 'Registros de auditoria' });

    await usuario.type(screen.getByRole('textbox', { name: 'Organização (id)' }), 'org');
    await usuario.type(screen.getByRole('textbox', { name: 'Ator (id)' }), 'ator');
    await usuario.type(screen.getByRole('textbox', { name: 'Tipo do recurso' }), 'pedido');
    await usuario.type(screen.getByRole('textbox', { name: 'Recurso (id)' }), 'rec');
    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-12-07' } });

    await vi.waitFor(() => {
      expect(url(roteador).get('recursoId')).toBe('rec');
    });
    expect(url(roteador).get('organizacaoId')).toBe('org');
    expect(url(roteador).get('atorId')).toBe('ator');
    expect(url(roteador).get('recursoTipo')).toBe('pedido');
    expect(url(roteador).get('ate')).toBe('2026-12-07');
  });

  it('período invertido não chama a API', async () => {
    const buscas = simular();
    montar('/plataforma/auditoria?de=2026-12-07&ate=2026-12-01');

    expect(await screen.findByText('Período inválido')).toBeVisible();
    expect(buscas).toHaveLength(0);
  });

  it('vazio', async () => {
    simular(() => HttpResponse.json(pagina([])));
    montar();
    expect(await screen.findByText('Nenhum registro encontrado')).toBeVisible();
  });

  it('erro mostra o detail', async () => {
    simular(() => problema(403, 'PLATAFORMA_ACESSO_NEGADO', 'Sem acesso à plataforma.'));
    montar();
    expect(await screen.findByText('Sem acesso à plataforma.')).toBeVisible();
  });
});
