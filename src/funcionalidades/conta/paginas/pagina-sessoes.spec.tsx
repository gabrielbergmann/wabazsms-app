import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import type { SessaoResumo } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { renderizar } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { MENSAGEM_SESSAO_JA_ENCERRADA, ordenarSessoes, PaginaSessoes } from './pagina-sessoes';

const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const FIREFOX_LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0';

function sessao(alteracoes: Partial<SessaoResumo>): SessaoResumo {
  return {
    id: 's1',
    tipo: 'APP',
    criadaEm: '2026-12-01T12:00:00.000Z',
    ultimoUsoEm: '2026-12-03T12:00:00.000Z',
    expiraEm: '2026-12-31T12:00:00.000Z',
    ip: '200.1.2.3',
    agenteUsuario: CHROME_MAC,
    atual: false,
    ...alteracoes,
  };
}

function simular(
  itens: SessaoResumo[],
  encerrar: () => Response = () => new HttpResponse(null, { status: 204 }),
) {
  const chamadas = { encerradas: [] as string[], outras: 0, listas: 0 };
  servidor.use(
    http.get(`${URL_API}/v1/sessoes`, () => {
      chamadas.listas += 1;
      return HttpResponse.json({ itens });
    }),
    http.delete(`${URL_API}/v1/sessoes/:id`, ({ params }) => {
      chamadas.encerradas.push(String(params.id));
      return encerrar();
    }),
    http.post(`${URL_API}/v1/sessoes/encerrar-outras`, () => {
      chamadas.outras += 1;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return chamadas;
}

const LISTA = [
  sessao({ id: 'antiga', ultimoUsoEm: '2026-12-01T12:00:00.000Z', agenteUsuario: FIREFOX_LINUX }),
  sessao({ id: 'atual', atual: true }),
];

describe('PaginaSessoes (RF35, RF36)', () => {
  it('ordena pelo último uso, marca a atual e não oferece encerrá-la', async () => {
    simular(LISTA);
    renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    const linhas = await screen.findAllByRole('row');
    expect(linhas[1]).toHaveTextContent('Chrome no macOS');
    expect(linhas[1]).toHaveTextContent('Esta sessão');
    expect(within(linhas[1]!).queryByRole('button', { name: /Encerrar/ })).toBeNull();
    expect(linhas[2]).toHaveTextContent('Firefox no Linux');
    expect(within(linhas[2]!).getByText('Firefox no Linux').parentElement).toHaveAttribute(
      'title',
      FIREFOX_LINUX,
    );
  });

  it('encerrar pede confirmação, chama a API e atualiza a lista', async () => {
    const chamadas = simular(LISTA);
    const { usuario } = renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    await usuario.click(
      await screen.findByRole('button', { name: 'Encerrar sessão de Firefox no Linux' }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar sessão' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Encerrar' }));
    await vi.waitFor(() => {
      expect(chamadas.encerradas).toEqual(['antiga']);
      expect(chamadas.listas).toBe(2);
    });
  });

  it('identifica a sessão da extensão e explica o que encerrar faz (RF09 da spec 010)', async () => {
    const chamadas = simular([...LISTA, sessao({ id: 'extensao', tipo: 'EXTENSAO' })]);
    const { usuario } = renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    const selo = await screen.findByText('Extensão do navegador');
    expect(selo.closest('tr')).toHaveTextContent('Chrome no macOS');
    await usuario.click(
      screen.getByRole('button', {
        name: 'Encerrar sessão de Extensão do navegador, Chrome no macOS',
      }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar sessão' });
    expect(dialogo).toHaveTextContent('A extensão vai parar de receber códigos neste navegador.');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Encerrar' }));
    await vi.waitFor(() => {
      expect(chamadas.encerradas).toEqual(['extensao']);
    });
  });

  it('sessão que já tinha sido encerrada avisa e atualiza', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const chamadas = simular(LISTA, () =>
      HttpResponse.json(
        { detail: 'x', codigo: 'IDENTIDADE_SESSAO_NAO_ENCONTRADA' },
        { status: 404 },
      ),
    );
    const { usuario } = renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    await usuario.click(
      await screen.findByRole('button', { name: 'Encerrar sessão de Firefox no Linux' }),
    );
    await usuario.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Encerrar' }),
    );
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'info', titulo: MENSAGEM_SESSAO_JA_ENCERRADA });
    });
    expect(chamadas.listas).toBe(2);
  });

  it('outro erro ao encerrar vira toast com o detail', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    simular(LISTA, () =>
      HttpResponse.json({ detail: 'Falhou.', rastreio: 'r-4' }, { status: 500 }),
    );
    const { usuario } = renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    await usuario.click(
      await screen.findByRole('button', { name: 'Encerrar sessão de Firefox no Linux' }),
    );
    await usuario.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Encerrar' }),
    );
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Falhou.',
        codigoRastreio: 'r-4',
      });
    });
  });

  it('"Encerrar todas as outras" chama a API depois de confirmar', async () => {
    const chamadas = simular(LISTA);
    const { usuario } = renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    await usuario.click(await screen.findByRole('button', { name: 'Encerrar todas as outras' }));
    const dialogo = await screen.findByRole('dialog', { name: 'Encerrar todas as outras sessões' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Encerrar as outras' }));
    await vi.waitFor(() => {
      expect(chamadas.outras).toBe(1);
    });
  });

  it('só com a sessão atual, não há "Encerrar todas as outras"; erro da lista vai para o aviso', async () => {
    simular([sessao({ atual: true })]);
    renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    await screen.findByText('Esta sessão');
    expect(screen.queryByRole('button', { name: 'Encerrar todas as outras' })).toBeNull();
  });

  it('erro ao listar aparece no aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/sessoes`, () =>
        HttpResponse.json({ detail: 'Fora do ar.' }, { status: 503 }),
      ),
    );
    renderizar(<PaginaSessoes />, { caminho: '/conta/sessoes' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Fora do ar.');
  });

  it('ordenarSessoes não altera a lista recebida', () => {
    const original = [...LISTA];
    expect(ordenarSessoes(LISTA).map((item) => item.id)).toEqual(['atual', 'antiga']);
    expect(LISTA).toEqual(original);
  });
});
