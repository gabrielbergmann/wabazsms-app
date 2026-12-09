import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { ID_LANDING, landingDeTeste } from '@/testes/landings';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { MOTIVOS_SLUG, TEXTO_SLUG_DISPONIVEL } from '../dominio/regras-landing';
import { PaginaNovaLanding } from './pagina-nova-landing';

const PROBLEMA = { 'Content-Type': 'application/problem+json' };

function montar() {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho: '/landings/nova',
    cliente,
    rotasExtras: [
      { path: '/landings', element: <h1>Lista aberta</h1> },
      { path: '/landings/nova', element: <PaginaNovaLanding /> },
      { path: '/landings/:idLanding/editar', element: <h1>Edição aberta</h1> },
    ],
  });
}

describe('PaginaNovaLanding', () => {
  it('cria só com o nome e abre a edição na etapa Empresa (RF07)', async () => {
    const corpos: unknown[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/landings`, async ({ request }) => {
        corpos.push(await request.json());
        return HttpResponse.json(landingDeTeste(), { status: 201 });
      }),
    );
    const { usuario, roteador } = montar();

    await usuario.type(screen.getByRole('textbox', { name: 'Nome da página' }), ' Atlas ');
    await usuario.click(screen.getByRole('button', { name: 'Criar e continuar' }));

    expect(await screen.findByRole('heading', { name: 'Edição aberta' })).toBeVisible();
    expect(corpos).toEqual([{ nome: 'Atlas' }]);
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}/editar`);
    expect(roteador.state.location.search).toBe('?etapa=empresa');
  });

  it('valida o nome antes de enviar', async () => {
    const { usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: 'Criar e continuar' }));
    expect(
      await screen.findByText('Informe o nome da página, com 2 a 120 caracteres.'),
    ).toBeVisible();
  });

  it('ao sair do slug mostra o motivo da API ou que está disponível (RF06)', async () => {
    const consultas: (string | null)[] = [];
    servidor.use(
      http.get(`${URL_API}/v1/landings/verificar-slug`, ({ request }) => {
        const slug = new URL(request.url).searchParams.get('slug');
        consultas.push(slug);
        return HttpResponse.json(
          slug === 'atlas'
            ? { disponivel: false, motivo: 'EM_USO' }
            : { disponivel: true, motivo: null },
        );
      }),
    );
    const { usuario } = montar();
    const slug = screen.getByRole('textbox', { name: 'Endereço (slug)' });

    await usuario.type(slug, 'atlas');
    await usuario.tab();
    expect(await screen.findByText(MOTIVOS_SLUG.EM_USO)).toBeVisible();
    expect(slug).toHaveAttribute('aria-invalid', 'true');

    await usuario.type(slug, '-digital');
    expect(screen.queryByText(MOTIVOS_SLUG.EM_USO)).not.toBeInTheDocument();
    await usuario.tab();
    expect(await screen.findByText(TEXTO_SLUG_DISPONIVEL)).toBeVisible();
    expect(consultas).toEqual(['atlas', 'atlas-digital']);
  });

  it('o 409 do slug vai para o campo e o texto digitado fica (RF08)', async () => {
    const corpos: unknown[] = [];
    servidor.use(
      http.get(`${URL_API}/v1/landings/verificar-slug`, () =>
        HttpResponse.json({ disponivel: true, motivo: null }),
      ),
      http.post(`${URL_API}/v1/landings`, async ({ request }) => {
        corpos.push(await request.json());
        return HttpResponse.json(
          {
            detail: 'Este endereço acabou de ser usado. Escolha outro.',
            codigo: 'LANDING_SLUG_INDISPONIVEL',
            rastreio: 'r-1',
          },
          { status: 409, headers: PROBLEMA },
        );
      }),
    );
    const { usuario } = montar();
    await usuario.type(screen.getByRole('textbox', { name: 'Nome da página' }), 'Atlas');
    await usuario.type(screen.getByRole('textbox', { name: 'Endereço (slug)' }), 'atlas');
    await usuario.click(screen.getByRole('button', { name: 'Criar e continuar' }));

    expect(
      await screen.findByText('Este endereço acabou de ser usado. Escolha outro.'),
    ).toBeVisible();
    expect(corpos).toEqual([{ nome: 'Atlas', slug: 'atlas' }]);
    expect(screen.getByRole('textbox', { name: 'Endereço (slug)' })).toHaveValue('atlas');
    expect(screen.getByRole('textbox', { name: 'Nome da página' })).toHaveValue('Atlas');
  });

  it('o limite da organização aparece num aviso (RF08)', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/landings`, () =>
        HttpResponse.json(
          {
            detail: 'A organização chegou ao limite de landings.',
            codigo: 'LANDING_LIMITE_ORGANIZACAO',
            rastreio: 'r-2',
          },
          { status: 422, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario } = montar();
    await usuario.type(screen.getByRole('textbox', { name: 'Nome da página' }), 'Atlas');
    await usuario.click(screen.getByRole('button', { name: 'Criar e continuar' }));
    expect(await screen.findByText('A organização chegou ao limite de landings.')).toBeVisible();
    expect(screen.getByText('r-2')).toBeVisible();
  });

  it('erros[] de validação vão para os campos', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/landings`, () =>
        HttpResponse.json(
          {
            detail: 'Dados inválidos.',
            codigo: 'VALIDACAO',
            erros: [{ campo: 'nome', mensagem: 'Nome com caractere não permitido.' }],
          },
          { status: 400, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario } = montar();
    await usuario.type(screen.getByRole('textbox', { name: 'Nome da página' }), 'Atlas');
    await usuario.click(screen.getByRole('button', { name: 'Criar e continuar' }));
    expect(await screen.findByText('Nome com caractere não permitido.')).toBeVisible();
  });

  it('Cancelar volta para a lista', async () => {
    const { usuario, roteador } = montar();
    await usuario.click(screen.getByRole('link', { name: 'Cancelar' }));
    expect(roteador.state.location.pathname).toBe('/landings');
  });
});
