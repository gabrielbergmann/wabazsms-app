import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { Landing } from '@/compartilhado/api/gerado/modelos';
import {
  ID_LANDING,
  landingDeTeste,
  landingPublicadaDeTeste,
  paginaLandingsDeTeste,
} from '@/testes/landings';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_SEM_GARANTIA } from '../dominio/regras-landing';
import { PaginaLandings } from './pagina-landings';

function simular(itens: Landing[] = [landingPublicadaDeTeste()]) {
  const buscas: URLSearchParams[] = [];
  servidor.use(
    http.get(`${URL_API}/v1/landings`, ({ request }) => {
      buscas.push(new URL(request.url).searchParams);
      return HttpResponse.json(paginaLandingsDeTeste(itens));
    }),
  );
  return buscas;
}

function montar(caminho = '/landings') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/landings', element: <PaginaLandings /> },
      { path: '/landings/nova', element: <h1>Nova aberta</h1> },
      { path: '/landings/:idLanding', element: <h1>Detalhe aberto</h1> },
      { path: '/landings/:idLanding/editar', element: <h1>Edição aberta</h1> },
    ],
  });
}

async function abrirMenu(usuario: ReturnType<typeof montar>['usuario'], nome: string) {
  await usuario.click(await screen.findByRole('button', { name: `Ações da landing ${nome}` }));
  return screen.findByRole('menu');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PaginaLandings', () => {
  it('lista com página e status da URL, mostra "Publicada" e o aviso (RF01, RF02, RF05)', async () => {
    const buscas = simular();
    const { usuario, roteador } = montar('/landings?status=PUBLICADA&pagina=2');

    const tabela = await screen.findByRole('table', { name: 'Landing pages da organização' });
    expect(
      within(tabela)
        .getAllByRole('columnheader')
        .map((celula) => celula.textContent),
    ).toEqual(['Página', 'Endereço', 'Status', 'Vence em', 'Criada em', 'Ações']);
    expect(await within(tabela).findByText('Publicada')).toBeVisible();
    expect(within(tabela).getByText('http://atlas-comunicacao.lp.localhost:3333')).toBeVisible();
    expect(buscas[0]?.get('status')).toBe('PUBLICADA');
    expect(buscas[0]?.get('pagina')).toBe('2');
    expect(buscas[0]?.get('tamanho')).toBe('20');
    expect(screen.getByText(TEXTO_SEM_GARANTIA)).toBeVisible();

    await usuario.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'RASCUNHO');
    const parametros = new URLSearchParams(roteador.state.location.search);
    expect(parametros.get('status')).toBe('RASCUNHO');
    expect(parametros.get('pagina')).toBeNull();
  });

  it('a linha abre o detalhe', async () => {
    simular();
    const { usuario, roteador } = montar();
    await usuario.click(await screen.findByText('Site institucional Atlas'));
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}`);
  });

  it('publicada não tem "Excluir"; copia o endereço e edita (RF03)', async () => {
    simular();
    const { usuario, roteador } = montar();
    const copiar = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const exibir = vi.spyOn(toast, 'exibirToast');

    let menu = await abrirMenu(usuario, 'Site institucional Atlas');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Abrir', 'Editar', 'Copiar endereço']);
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Copiar endereço' }));
    expect(copiar).toHaveBeenCalledWith('http://atlas-comunicacao.lp.localhost:3333');
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Endereço copiado' });
    });
    expect(roteador.state.location.pathname).toBe('/landings');

    menu = await abrirMenu(usuario, 'Site institucional Atlas');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Editar' }));
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}/editar`);
  });

  it('avisa quando não dá para copiar o endereço', async () => {
    simular();
    const { usuario } = montar();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('negado'));
    const exibir = vi.spyOn(toast, 'exibirToast');

    const menu = await abrirMenu(usuario, 'Site institucional Atlas');
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Copiar endereço' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'erro',
        titulo: 'Não foi possível copiar. Selecione e copie à mão.',
      });
    });
  });

  it('vencida tem "Excluir", e confirmar chama DELETE e recarrega a lista (RF03, RF33)', async () => {
    const buscas = simular([landingDeTeste({ status: 'VENCIDA', nome: 'Antiga' })]);
    const exclusoes: string[] = [];
    servidor.use(
      http.delete(`${URL_API}/v1/landings/:id`, ({ params }) => {
        exclusoes.push(String(params.id));
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { usuario, roteador } = montar();
    const exibir = vi.spyOn(toast, 'exibirToast');

    const menu = await abrirMenu(usuario, 'Antiga');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual(['Abrir', 'Editar', 'Excluir']);
    await usuario.click(within(menu).getByRole('menuitem', { name: 'Abrir' }));
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}`);
    await roteador.navigate('/landings');

    await usuario.click(
      within(await abrirMenu(usuario, 'Antiga')).getByRole('menuitem', { name: 'Excluir' }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Excluir landing page?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Excluir' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Landing page excluída' });
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(exclusoes).toEqual([ID_LANDING]);
    expect(buscas.length).toBeGreaterThan(1);
  });

  it('mostra o detail quando a API não deixa excluir (RF33)', async () => {
    simular([landingDeTeste({ nome: 'Rascunho' })]);
    servidor.use(
      http.delete(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          {
            detail: 'Só dá para excluir rascunho ou landing vencida.',
            codigo: 'LANDING_NAO_PODE_EXCLUIR',
            rastreio: 'r-1',
          },
          { status: 422, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    const { usuario } = montar();

    await usuario.click(
      within(await abrirMenu(usuario, 'Rascunho')).getByRole('menuitem', { name: 'Excluir' }),
    );
    const dialogo = await screen.findByRole('dialog', { name: 'Excluir landing page?' });
    await usuario.click(within(dialogo).getByRole('button', { name: 'Excluir' }));
    expect(
      await within(dialogo).findByText('Só dá para excluir rascunho ou landing vencida.'),
    ).toBeVisible();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sem landings, mostra o estado vazio com "Criar nova landing page" (RF04)', async () => {
    simular([]);
    const { usuario, roteador } = montar();

    expect(await screen.findByText('Nenhuma landing page criada')).toBeVisible();
    const links = screen.getAllByRole('link', { name: 'Criar nova landing page' });
    expect(links).toHaveLength(2);
    await usuario.click(links[1]!);
    expect(roteador.state.location.pathname).toBe('/landings/nova');
  });

  it('com filtro e sem resultado, oferece limpar o filtro', async () => {
    simular([]);
    const { usuario, roteador } = montar('/landings?status=RETIRADA');

    expect(await screen.findByText('Nenhuma landing page encontrada')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(new URLSearchParams(roteador.state.location.search).get('status')).toBeNull();
  });

  it('mostra o erro da API na lista', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/landings`, () =>
        HttpResponse.json(
          { detail: 'Falha ao listar.', codigo: 'ERRO_INESPERADO', rastreio: 'r-2' },
          { status: 500, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Falha ao listar.')).toBeVisible();
  });
});
