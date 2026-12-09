import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { AtualizarLandingEntrada, Landing } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import {
  catalogoVisualDeTeste,
  ID_IMAGEM_LOGO,
  ID_LANDING,
  imagemDeTeste,
  landingDeTeste,
  landingPublicadaDeTeste,
} from '@/testes/landings';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_REVISAO_JURIDICA } from '../componentes/etapa-legal';
import { MENSAGEM_TAMANHO_IMAGEM, MENSAGEM_TIPO_IMAGEM } from '../dominio/imagens-landing';
import { TEXTO_SEM_GARANTIA } from '../dominio/regras-landing';
import { PaginaEditarLanding } from './pagina-editar-landing';

const PROBLEMA = { 'Content-Type': 'application/problem+json' };
const URL_PREVIA = 'http://atlas-comunicacao.lp.localhost:3333/_previa?token=abc';

interface Estado {
  landing: Landing;
  patches: AtualizarLandingEntrada[];
  previas: number;
}

/** API simulada: detalhe, PATCH (mescla a seção enviada), catálogo e prévia. */
function simular(landing: Landing = landingDeTeste(), expiraEm = '2099-01-01T00:00:00.000Z') {
  const estado: Estado = { landing, patches: [], previas: 0 };
  servidor.use(
    http.get(`${URL_API}/v1/landings/modelos`, () => HttpResponse.json(catalogoVisualDeTeste())),
    http.get(`${URL_API}/v1/landings/:id`, () => HttpResponse.json(estado.landing)),
    http.patch(`${URL_API}/v1/landings/:id`, async ({ request }) => {
      const corpo = (await request.json()) as AtualizarLandingEntrada;
      estado.patches.push(corpo);
      estado.landing = {
        ...estado.landing,
        ...(corpo.slug !== undefined && { slug: corpo.slug }),
        dados: { ...estado.landing.dados, ...corpo.dados } as Landing['dados'],
      };
      return HttpResponse.json(estado.landing);
    }),
    http.post(`${URL_API}/v1/landings/:id/previa`, () => {
      estado.previas += 1;
      return HttpResponse.json({ url: URL_PREVIA, expiraEm });
    }),
  );
  return estado;
}

function montar(etapa?: string) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  const consulta = etapa === undefined ? '' : `?etapa=${etapa}`;
  return renderizar(<p>fora</p>, {
    caminho: `/landings/${ID_LANDING}/editar${consulta}`,
    cliente,
    rotasExtras: [
      { path: '/landings', element: <h1>Lista aberta</h1> },
      { path: '/landings/:idLanding', element: <h1>Detalhe aberto</h1> },
      { path: '/landings/:idLanding/editar', element: <PaginaEditarLanding /> },
    ],
  });
}

function urlDe(entrada: RequestInfo | URL): string {
  if (typeof entrada === 'string') return entrada;
  return entrada instanceof URL ? entrada.href : entrada.url;
}

function etapaNaUrl(roteador: ReturnType<typeof montar>['roteador']) {
  return new URLSearchParams(roteador.state.location.search).get('etapa');
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('PaginaEditarLanding: etapas', () => {
  it('mostra as seis etapas em ordem com a atual marcada (RF09)', async () => {
    simular();
    const { usuario, roteador } = montar('contato');

    const etapas = await screen.findByRole('list', { name: 'Etapas da landing page' });
    const itens = within(etapas)
      .getAllByRole('listitem')
      .filter((item) => item.textContent !== '');
    expect(itens.map((item) => item.textContent.replace(/^\d|\(.*\)$/g, ''))).toEqual([
      'Empresa',
      'Contato',
      'Institucional',
      'Legal',
      'Identidade visual',
      'Prévia e publicação',
    ]);
    expect(itens[1]).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('form', { name: 'Informações de contato' })).toBeVisible();

    await usuario.click(within(etapas).getByRole('button', { name: /Legal/ }));
    expect(etapaNaUrl(roteador)).toBe('legal');
  });

  it('etapa inválida na URL abre Empresa', async () => {
    simular();
    montar('xyz');
    expect(await screen.findByRole('form', { name: 'Informações da empresa' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Nome da empresa' })).toHaveValue(
      'Atlas Comunicação Digital',
    );
  });

  it('"Salvar e continuar" em Contato envia só dados.contato e avança (RF10)', async () => {
    const estado = simular();
    const { usuario, roteador } = montar('contato');

    const email = await screen.findByRole('textbox', { name: 'E-mail' });
    await usuario.type(email, 'contato@atlas.com.br');
    await usuario.type(screen.getByRole('textbox', { name: 'WhatsApp' }), '(11) 98842-7310');
    await usuario.selectOptions(screen.getByRole('combobox', { name: 'UF' }), 'SP');
    await usuario.click(screen.getByRole('button', { name: 'Salvar e continuar' }));

    await waitFor(() => {
      expect(etapaNaUrl(roteador)).toBe('institucional');
    });
    expect(estado.patches).toEqual([
      {
        dados: {
          contato: {
            email: 'contato@atlas.com.br',
            whatsapp: '11988427310',
            uf: 'SP',
            pais: 'Brasil',
            horarioAtendimento: 'Segunda a sexta, das 9h às 18h',
          },
        },
      },
    ]);
    expect(screen.queryByText('Você tem alterações não salvas.')).not.toBeInTheDocument();
  });

  it('valida no campo antes de enviar (RF11)', async () => {
    const estado = simular();
    const { usuario } = montar('contato');
    await usuario.type(await screen.findByRole('textbox', { name: 'E-mail' }), 'x');
    await usuario.click(screen.getByRole('button', { name: 'Salvar e continuar' }));
    expect(
      await screen.findByText('Informe um e-mail válido, como contato@empresa.com.br.'),
    ).toBeVisible();
    expect(estado.patches).toEqual([]);
  });

  it('aplica os erros[] da API no campo, com ou sem o prefixo dados. (RF11)', async () => {
    simular();
    servidor.use(
      http.patch(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          {
            detail: 'Dados inválidos.',
            codigo: 'VALIDACAO',
            erros: [
              { campo: 'contato.email', mensagem: 'E-mail recusado pela API.' },
              { campo: 'dados.contato.redesSociais.site', mensagem: 'Site recusado.' },
            ],
          },
          { status: 400, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario, roteador } = montar('contato');
    await usuario.type(await screen.findByRole('textbox', { name: 'E-mail' }), 'a@b.com');
    await usuario.click(screen.getByRole('button', { name: 'Salvar e continuar' }));

    expect(await screen.findByText('E-mail recusado pela API.')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'E-mail' })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Site recusado.')).toBeVisible();
    expect(etapaNaUrl(roteador)).toBe('contato');
  });

  it('erro sem campo aparece num aviso com o rastreio', async () => {
    simular();
    servidor.use(
      http.patch(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          {
            detail: 'Esta landing não pode mais ser editada.',
            codigo: 'LANDING_EDICAO_NAO_PERMITIDA',
            rastreio: 'r-9',
          },
          { status: 409, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario } = montar('empresa');
    await usuario.type(await screen.findByRole('textbox', { name: 'Razão social' }), 'Atlas');
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(await screen.findByText('Esta landing não pode mais ser editada.')).toBeVisible();
    expect(screen.getByText('r-9')).toBeVisible();
  });

  it('"Salvar rascunho" grava a Empresa e fica na etapa (RF10)', async () => {
    const estado = simular();
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario, roteador } = montar('empresa');

    await usuario.type(await screen.findByRole('textbox', { name: 'CNPJ' }), '11.222.333/0001-81');
    await usuario.type(screen.getByRole('textbox', { name: 'Ano de fundação' }), '2016');
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    await waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Rascunho salvo' });
    });
    expect(estado.patches[0]).toEqual({
      dados: {
        empresa: {
          nomeEmpresa: 'Atlas Comunicação Digital',
          descricao: 'Estratégia digital.',
          cnpj: '11222333000181',
          anoFundacao: 2016,
        },
      },
    });
    expect(etapaNaUrl(roteador)).toBe('empresa');
  });

  it('mudar de etapa com alteração não salva mostra a BarraSalvar; Descartar segue (RF15)', async () => {
    const estado = simular();
    const { usuario, roteador } = montar('empresa');

    await usuario.type(await screen.findByRole('textbox', { name: 'Segmento' }), 'Marketing');
    await usuario.click(screen.getByRole('button', { name: /Contato/ }));

    const barra = await screen.findByRole('region', { name: 'Alterações não salvas' });
    expect(within(barra).getByText('Você tem alterações não salvas.')).toBeVisible();
    expect(etapaNaUrl(roteador)).toBe('empresa');

    await usuario.click(within(barra).getByRole('button', { name: 'Descartar' }));
    await waitFor(() => {
      expect(etapaNaUrl(roteador)).toBe('contato');
    });
    expect(estado.patches).toEqual([]);
    expect(screen.queryByRole('region', { name: 'Alterações não salvas' })).not.toBeInTheDocument();
  });

  it('na BarraSalvar, Salvar grava e segue; com erro, fica na etapa (RF15)', async () => {
    const estado = simular();
    const { usuario, roteador } = montar('empresa');

    await usuario.type(await screen.findByRole('textbox', { name: 'Segmento' }), 'Marketing');
    await usuario.click(screen.getByRole('link', { name: /Voltar|Ver landing page/ }));
    let barra = await screen.findByRole('region', { name: 'Alterações não salvas' });
    await usuario.click(within(barra).getByRole('button', { name: 'Salvar' }));
    await screen.findByRole('heading', { name: 'Detalhe aberto' });
    expect(estado.patches[0]?.dados?.empresa?.segmento).toBe('Marketing');

    await roteador.navigate(`/landings/${ID_LANDING}/editar?etapa=empresa`);
    const cnpj = await screen.findByRole('textbox', { name: 'CNPJ' });
    await usuario.type(cnpj, '123');
    await usuario.click(screen.getByRole('button', { name: /Legal/ }));
    barra = await screen.findByRole('region', { name: 'Alterações não salvas' });
    await usuario.click(within(barra).getByRole('button', { name: 'Salvar' }));
    expect(
      await screen.findByText(
        'Confira o CNPJ: são 14 números e os dígitos verificadores precisam bater.',
      ),
    ).toBeVisible();
    expect(etapaNaUrl(roteador)).toBe('empresa');
    expect(screen.queryByRole('region', { name: 'Alterações não salvas' })).not.toBeInTheDocument();
  });

  it('retirada não abre a edição e vai para o detalhe (RF16)', async () => {
    simular(landingPublicadaDeTeste({ status: 'RETIRADA' }));
    const { roteador } = montar();
    expect(await screen.findByRole('heading', { name: 'Detalhe aberto' })).toBeVisible();
    expect(roteador.state.location.pathname).toBe(`/landings/${ID_LANDING}`);
  });

  it('404 mostra "Landing page não encontrada"', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          { detail: 'Landing não encontrada.', codigo: 'LANDING_NAO_ENCONTRADA' },
          { status: 404, headers: PROBLEMA },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Landing page não encontrada')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Voltar para landing pages' })).toHaveAttribute(
      'href',
      '/landings',
    );
  });

  it('outro erro do detalhe aparece num aviso', async () => {
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          { detail: 'Falha inesperada.', codigo: 'ERRO_INESPERADO' },
          { status: 500, headers: PROBLEMA },
        ),
      ),
    );
    montar();
    expect(await screen.findByText('Falha inesperada.')).toBeVisible();
  });
});

describe('PaginaEditarLanding: Institucional e Legal', () => {
  it('adiciona e remove serviços, até 8 (RF11)', async () => {
    const estado = simular();
    const { usuario } = montar('institucional');

    await usuario.type(await screen.findByRole('textbox', { name: 'Sobre a empresa' }), 'Agência');
    const adicionar = screen.getByRole('button', { name: 'Adicionar produto ou serviço' });
    for (let i = 0; i < 8; i += 1) await usuario.click(adicionar);
    expect(adicionar).toBeDisabled();
    await usuario.click(screen.getByRole('button', { name: 'Remover o item 8' }));
    expect(adicionar).toBeEnabled();
    for (let i = 7; i > 1; i -= 1) {
      await usuario.click(screen.getByRole('button', { name: `Remover o item ${i}` }));
    }

    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(
      await screen.findByText('Informe o nome do produto ou serviço, com até 80 caracteres.'),
    ).toBeVisible();
    await usuario.type(screen.getByRole('textbox', { name: 'Nome do item 1' }), 'Mídia paga');
    await usuario.type(screen.getByRole('textbox', { name: 'Descrição do item 1' }), 'Anúncios');
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    await waitFor(() => {
      expect(estado.patches).toEqual([
        {
          dados: {
            institucional: {
              sobre: 'Agência',
              servicos: [{ titulo: 'Mídia paga', descricao: 'Anúncios' }],
            },
          },
        },
      ]);
    });
  });

  it('"Usar modelo" preenche os textos legais sem PATCH e mostra o aviso do jurídico (RF14)', async () => {
    const estado = simular();
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id/textos-legais-padrao`, () =>
        HttpResponse.json({ politicaPrivacidade: 'Política modelo', termosUso: 'Termos modelo' }),
      ),
    );
    const { usuario } = montar('legal');

    expect(await screen.findByText(TEXTO_REVISAO_JURIDICA)).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Usar modelo' }));
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: 'Política de Privacidade' })).toHaveValue(
        'Política modelo',
      );
    });
    expect(screen.getByRole('textbox', { name: 'Termos de Uso' })).toHaveValue('Termos modelo');
    expect(estado.patches).toEqual([]);

    await usuario.click(screen.getByRole('button', { name: 'Salvar e continuar' }));
    await waitFor(() => {
      expect(estado.patches).toEqual([
        {
          dados: { legal: { politicaPrivacidade: 'Política modelo', termosUso: 'Termos modelo' } },
        },
      ]);
    });
  });

  it('falha ao buscar o modelo legal mostra o erro', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/landings/:id/textos-legais-padrao`, () =>
        HttpResponse.json(
          { detail: 'Modelos indisponíveis.', codigo: 'ERRO_INESPERADO' },
          { status: 503, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario } = montar('legal');
    await usuario.click(await screen.findByRole('button', { name: 'Usar modelo' }));
    expect(await screen.findByText('Modelos indisponíveis.')).toBeVisible();
  });
});

describe('PaginaEditarLanding: Identidade visual e imagens', () => {
  it('oferece o catálogo da API e mantém logotipo e galeria no PATCH (RF13)', async () => {
    const landing = landingDeTeste({ imagens: [imagemDeTeste()] });
    landing.dados.identidadeVisual.logoImagemId = ID_IMAGEM_LOGO;
    const estado = simular(landing);
    const { usuario } = montar('identidade');

    const modelos = await screen.findByRole('group', { name: 'Modelo' });
    expect(within(modelos).getAllByRole('radio')).toHaveLength(3);
    await usuario.click(within(modelos).getByRole('radio', { name: /Moderno/ }));
    const cores = screen.getByRole('group', { name: 'Cor principal' });
    await usuario.click(within(cores).getByRole('radio', { name: /#2a56c6/ }));
    await usuario.click(
      within(screen.getByRole('group', { name: 'Estilo' })).getByRole('radio', { name: /Escuro/ }),
    );
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));

    await waitFor(() => {
      expect(estado.patches).toEqual([
        {
          dados: {
            identidadeVisual: {
              modelo: 'MODERNO',
              corPrincipal: '#2a56c6',
              estilo: 'ESCURO',
              logoImagemId: ID_IMAGEM_LOGO,
              galeriaImagemIds: [],
            },
          },
        },
      ]);
    });
  });

  it('valida a cor digitada (RF11)', async () => {
    simular();
    const { usuario } = montar('identidade');
    const cor = await screen.findByRole('textbox', { name: 'Outra cor' });
    await usuario.clear(cor);
    await usuario.type(cor, 'verde');
    await usuario.click(screen.getByRole('button', { name: 'Salvar rascunho' }));
    expect(
      await screen.findByText('Informe a cor no formato #RRGGBB, como #0f7a52.'),
    ).toBeVisible();
  });

  it('erro do catálogo aparece num aviso', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/landings/modelos`, () =>
        HttpResponse.json(
          { detail: 'Catálogo indisponível.', codigo: 'ERRO_INESPERADO' },
          { status: 500, headers: PROBLEMA },
        ),
      ),
    );
    montar('identidade');
    expect(await screen.findByText('Catálogo indisponível.')).toBeVisible();
  });

  it('recusa GIF e arquivo de 6 MB sem requisição; PNG vai em FormData (RF17)', async () => {
    simular();
    const usuario = userEvent.setup({ applyAccept: false });
    const fetchOriginal = globalThis.fetch.bind(globalThis);
    const envios: RequestInit[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation((entrada, opcoes) => {
      if (urlDe(entrada).endsWith(`/v1/landings/${ID_LANDING}/imagens`)) {
        envios.push(opcoes ?? {});
        return Promise.resolve(Response.json(imagemDeTeste(), { status: 201 }));
      }
      return fetchOriginal(entrada, opcoes);
    });
    montar('identidade');
    const logotipo = await screen.findByLabelText('Logotipo');

    await usuario.upload(logotipo, new File(['gif'], 'anima.gif', { type: 'image/gif' }));
    expect(await screen.findByText(MENSAGEM_TIPO_IMAGEM)).toBeVisible();

    const grande = new File(['x'], 'grande.png', { type: 'image/png' });
    Object.defineProperty(grande, 'size', { value: 6 * 1024 * 1024 });
    await usuario.upload(logotipo, grande);
    expect(await screen.findByText(MENSAGEM_TAMANHO_IMAGEM)).toBeVisible();
    expect(envios).toHaveLength(0);

    const png = new File(['png'], 'logo.png', { type: 'image/png' });
    Object.defineProperty(png, 'size', { value: 1024 * 1024 });
    await usuario.upload(logotipo, png);
    await waitFor(() => {
      expect(envios).toHaveLength(1);
    });
    const corpo = envios[0]?.body;
    expect(corpo).toBeInstanceOf(FormData);
    expect((corpo as FormData).get('uso')).toBe('LOGO');
    expect((corpo as FormData).get('arquivo')).toBe(png);
    expect(new Headers(envios[0]?.headers).get('Content-Type')).toBeNull();
    expect(envios[0]?.method).toBe('POST');
    await waitFor(() => {
      expect(screen.queryByText(MENSAGEM_TAMANHO_IMAGEM)).not.toBeInTheDocument();
    });
  });

  it('mostra o detail da API junto do campo de imagem (RF20)', async () => {
    simular();
    const fetchOriginal = globalThis.fetch.bind(globalThis);
    vi.spyOn(globalThis, 'fetch').mockImplementation((entrada, opcoes) => {
      if (urlDe(entrada).endsWith('/imagens')) {
        return Promise.resolve(
          Response.json(
            {
              detail: 'A imagem passa de 4000 × 4000 px.',
              codigo: 'LANDING_IMAGEM_DIMENSOES_INVALIDAS',
            },
            { status: 400, headers: PROBLEMA },
          ),
        );
      }
      return fetchOriginal(entrada, opcoes);
    });
    const { usuario } = montar('identidade');
    const galeria = await screen.findByLabelText('Galeria de imagens');
    await usuario.upload(galeria, new File(['png'], 'foto.png', { type: 'image/png' }));
    expect(await screen.findByText('A imagem passa de 4000 × 4000 px.')).toBeVisible();
    expect(galeria).toHaveAttribute('aria-invalid', 'true');
  });

  it('miniaturas leem o conteúdo da API com alt; remove; galeria cheia desabilita o envio (RF18, RF19)', async () => {
    const galeria = Array.from({ length: 6 }, (_, indice) =>
      imagemDeTeste({ id: `0193a4c1-2222-7000-8000-00000000001${indice}`, uso: 'GALERIA' }),
    );
    const landing = landingDeTeste({ imagens: [imagemDeTeste(), ...galeria] });
    landing.dados.identidadeVisual.logoImagemId = ID_IMAGEM_LOGO;
    landing.dados.identidadeVisual.galeriaImagemIds = galeria.map((imagem) => imagem.id).reverse();
    simular(landing);
    const remocoes: string[] = [];
    servidor.use(
      http.delete(`${URL_API}/v1/landings/:id/imagens/:imagemId`, ({ params }) => {
        remocoes.push(String(params.imagemId));
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { usuario } = montar('identidade');

    const logo = await screen.findByRole('img', { name: 'Logotipo' });
    expect(logo.getAttribute('src')).toMatch(
      new RegExp(`^${URL_API}/v1/landings/${ID_LANDING}/imagens/${ID_IMAGEM_LOGO}/conteudo$`),
    );
    const primeira = screen.getByRole('img', { name: 'Imagem 1 da galeria' });
    expect(primeira.getAttribute('src')).toMatch(/0193a4c1-2222-7000-8000-000000000015\/conteudo$/);
    expect(screen.getAllByRole('img', { name: /da galeria$/ })).toHaveLength(6);
    expect(screen.getByLabelText('Galeria de imagens')).toBeDisabled();
    expect(screen.getByLabelText('Logotipo')).toBeEnabled();

    await usuario.click(screen.getByRole('button', { name: 'Remover logotipo' }));
    await waitFor(() => {
      expect(remocoes).toEqual([ID_IMAGEM_LOGO]);
    });
  });
});

describe('PaginaEditarLanding: prévia e publicação', () => {
  it('mostra a prévia da API num iframe, com Mobile e nova aba (RF21, RF22)', async () => {
    const estado = simular();
    const { usuario } = montar('publicacao');

    const iframe = await screen.findByTitle('Prévia da landing');
    expect(iframe).toHaveAttribute('src', URL_PREVIA);
    expect(iframe).toHaveAttribute('sandbox', '');
    expect(iframe).toHaveStyle({ width: '100%' });
    await usuario.click(screen.getByRole('button', { name: /Mobile/ }));
    expect(iframe).toHaveStyle({ width: '390px' });
    const novaAba = screen.getByRole('link', { name: 'Abrir em nova aba' });
    expect(novaAba).toHaveAttribute('href', URL_PREVIA);
    expect(novaAba).toHaveAttribute('target', '_blank');
    expect(novaAba).toHaveAttribute('rel', 'noopener noreferrer');
    expect(screen.getByText(TEXTO_SEM_GARANTIA)).toBeVisible();

    await usuario.click(screen.getByRole('button', { name: 'Atualizar prévia' }));
    await waitFor(() => {
      expect(estado.previas).toBe(2);
    });
  });

  it('reutiliza a prévia válida e pede outra depois de expiraEm (RF23)', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-08T12:00:00.000Z'));
    const estado = simular(landingDeTeste(), '2026-12-08T12:30:00.000Z');
    const { usuario } = montar('publicacao');
    await screen.findByTitle('Prévia da landing');
    expect(estado.previas).toBe(1);

    await usuario.click(screen.getByRole('button', { name: /Empresa/ }));
    await screen.findByRole('form', { name: 'Informações da empresa' });
    await usuario.click(screen.getByRole('button', { name: /Prévia e publicação/ }));
    await screen.findByTitle('Prévia da landing');
    expect(estado.previas).toBe(1);

    await usuario.click(screen.getByRole('button', { name: /Empresa/ }));
    await screen.findByRole('form', { name: 'Informações da empresa' });
    vi.setSystemTime(new Date('2026-12-08T12:31:00.000Z'));
    await usuario.click(screen.getByRole('button', { name: /Prévia e publicação/ }));
    await waitFor(() => {
      expect(estado.previas).toBe(2);
    });
  });

  it('erro da prévia aparece num aviso', async () => {
    simular();
    servidor.use(
      http.post(`${URL_API}/v1/landings/:id/previa`, () =>
        HttpResponse.json(
          { detail: 'Prévia indisponível.', codigo: 'ERRO_INESPERADO' },
          { status: 503, headers: PROBLEMA },
        ),
      ),
    );
    montar('publicacao');
    expect(await screen.findByText('Prévia indisponível.')).toBeVisible();
  });

  it('com pendências, "Publicar" fica desabilitado e cada uma leva à etapa (RF24)', async () => {
    simular(
      landingDeTeste({
        pendencias: [
          { campo: 'contato.email', mensagem: 'Informe o e-mail de contato.' },
          { campo: 'legal.termosUso', mensagem: 'Informe os Termos de Uso.' },
        ],
      }),
    );
    const { usuario, roteador } = montar('publicacao');

    expect(await screen.findByText('Informe o e-mail de contato.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Publicar landing page' })).toBeDisabled();
    const links = screen.getAllByRole('link', { name: /^Ir para/ });
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/landings/${ID_LANDING}/editar?etapa=contato`,
      `/landings/${ID_LANDING}/editar?etapa=legal`,
    ]);
    await usuario.click(screen.getByRole('link', { name: 'Ir para Legal' }));
    expect(etapaNaUrl(roteador)).toBe('legal');
  });

  it('sem pendências, "Publicar landing page" abre o modal de prazo (RF25)', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/landings/precos`, () =>
        HttpResponse.json({ itens: [{ prazoHoras: 24, precoCentavos: 1_500 }] }),
      ),
      http.get(`${URL_API}/v1/carteira`, () =>
        HttpResponse.json({ saldoDisponivelCentavos: 10_000 }),
      ),
    );
    const { usuario } = montar('publicacao');
    expect(await screen.findByText('Tudo preenchido para publicar.')).toBeVisible();
    await usuario.click(screen.getByRole('button', { name: 'Publicar landing page' }));
    expect(await screen.findByRole('dialog', { name: 'Publicar landing page' })).toBeVisible();
  });

  it('slug editável: verifica e salva o endereço (RF12)', async () => {
    const estado = simular();
    servidor.use(
      http.get(`${URL_API}/v1/landings/verificar-slug`, () =>
        HttpResponse.json({ disponivel: false, motivo: 'RESERVADO' }),
      ),
    );
    const exibir = vi.spyOn(toast, 'exibirToast');
    const { usuario } = montar('publicacao');

    const slug = await screen.findByRole('textbox', { name: 'Endereço (slug)' });
    expect(slug).toHaveValue('atlas-comunicacao');
    expect(slug).not.toHaveAttribute('readonly');
    await usuario.clear(slug);
    await usuario.type(slug, 'admin');
    await usuario.tab();
    expect(await screen.findByText('Este endereço é reservado. Escolha outro.')).toBeVisible();
    await usuario.clear(slug);
    await usuario.type(slug, 'atlas-digital');
    await usuario.click(screen.getByRole('button', { name: 'Salvar endereço' }));
    await waitFor(() => {
      expect(estado.patches).toEqual([{ slug: 'atlas-digital' }]);
    });
    expect(exibir).toHaveBeenCalledWith({ tom: 'sucesso', titulo: 'Endereço salvo' });
  });

  it('slug recusado pela API aparece no campo (RF12)', async () => {
    simular();
    servidor.use(
      http.patch(`${URL_API}/v1/landings/:id`, () =>
        HttpResponse.json(
          { detail: 'Endereço em uso.', codigo: 'LANDING_SLUG_INDISPONIVEL' },
          { status: 409, headers: PROBLEMA },
        ),
      ),
    );
    const { usuario } = montar('publicacao');
    const slug = await screen.findByRole('textbox', { name: 'Endereço (slug)' });
    await usuario.type(slug, '-2');
    await usuario.click(screen.getByRole('button', { name: 'Salvar endereço' }));
    expect(await screen.findByText('Endereço em uso.')).toBeVisible();
  });

  it('com slugEditavel false, o endereço fica só para leitura (RF12)', async () => {
    simular(landingPublicadaDeTeste());
    montar('publicacao');
    const slug = await screen.findByRole('textbox', { name: 'Endereço (slug)' });
    expect(slug).toHaveAttribute('readonly');
    expect(slug).toHaveValue('atlas-comunicacao');
    expect(screen.queryByRole('button', { name: 'Salvar endereço' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publicar landing page' })).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'http://atlas-comunicacao.lp.localhost:3333' }),
    ).toBeVisible();
  });
});
