import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { SessaoAtual } from '@/compartilhado/api/gerado/modelos';
import * as toast from '@/compartilhado/ui/toast';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { MENSAGEM_DOIS_FATORES_DESATIVADA } from '../componentes/desativacao-dois-fatores';
import { MENSAGEM_SEGUNDO_FATOR_OBRIGATORIO, PaginaSeguranca } from './pagina-seguranca';

const CODIGOS = Array.from({ length: 10 }, (_, indice) => `ABCD${indice}-EFGH${indice}`);
const CONFIGURACAO = {
  segredoBase32: 'JBSWY3DPEHPK3PXP',
  otpauthUri: 'otpauth://totp/WabazSMS:ana@empresa.com.br?secret=JBSWY3DPEHPK3PXP&issuer=WabazSMS',
};

function comDoisFatores(ativo: boolean): SessaoAtual {
  const sessao = sessaoDeTeste();
  sessao.usuario.doisFatoresAtivo = ativo;
  return sessao;
}

function montar(sessao: SessaoAtual, caminho = '/conta/seguranca') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessao);
  return renderizar(<PaginaSeguranca />, {
    caminho,
    cliente,
    rotasExtras: [{ path: '/organizacao/equipe', element: <h1>Equipe</h1> }],
  });
}

describe('PaginaSeguranca: ativação (RF30 a RF32, RF42)', () => {
  it('ativa com QR Code e código, mostra os códigos uma vez e volta à área pedida', async () => {
    let ativa = false;
    let buscasSessao = 0;
    const corpos: unknown[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/configuracao`, () =>
        HttpResponse.json(CONFIGURACAO),
      ),
      http.post(`${URL_API}/v1/conta/dois-fatores/ativar`, async ({ request }) => {
        corpos.push(await request.json());
        ativa = true;
        return HttpResponse.json({ codigosRecuperacao: CODIGOS });
      }),
      http.get(`${URL_API}/v1/sessao`, () => {
        buscasSessao += 1;
        return HttpResponse.json(comDoisFatores(ativa));
      }),
    );
    const { usuario, roteador, cliente } = montar(
      comDoisFatores(false),
      '/conta/seguranca?obrigatoria=1&voltar=%2Forganizacao%2Fequipe',
    );
    expect(screen.getByText(MENSAGEM_SEGUNDO_FATOR_OBRIGATORIO)).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Ativar verificação em duas etapas' }));
    expect(await screen.findByRole('img', { name: /QR Code para configurar/ })).toBeInTheDocument();
    expect(screen.getByText(CONFIGURACAO.segredoBase32)).toBeInTheDocument();
    await usuario.type(screen.getByLabelText(/Código do aplicativo/), '123456');
    await usuario.click(screen.getByRole('button', { name: 'Ativar' }));

    const dialogo = await screen.findByRole('dialog', {
      name: 'Guarde seus códigos de recuperação',
    });
    expect(within(dialogo).getAllByRole('listitem')).toHaveLength(10);
    // A sessão nova (cookie trocado pela ativação) é buscada na hora, com os códigos abertos.
    await vi.waitFor(() => {
      expect(buscasSessao).toBeGreaterThanOrEqual(1);
    });
    expect(within(dialogo).getByRole('button', { name: 'Copiar todos' })).toBeInTheDocument();
    const concluir = within(dialogo).getByRole('button', { name: 'Concluir' });
    expect(concluir).toBeDisabled();
    await usuario.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await usuario.click(within(dialogo).getByLabelText('Guardei os códigos em lugar seguro'));
    await usuario.click(concluir);

    await screen.findByRole('heading', { name: 'Equipe' });
    expect(roteador.state.location.pathname).toBe('/organizacao/equipe');
    expect(corpos).toEqual([{ codigo: '123456' }]);
    // Nada do segredo nem dos códigos fica no cache do TanStack Query (RF34).
    const cache = JSON.stringify(
      cliente
        .getMutationCache()
        .getAll()
        .map((m) => m.state.data),
    );
    expect(cache).not.toContain(CONFIGURACAO.segredoBase32);
    expect(cache).not.toContain(CODIGOS[0]);
  });

  it('código errado fica no campo; configuração perdida volta ao início', async () => {
    let vez = 0;
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/configuracao`, () =>
        HttpResponse.json(CONFIGURACAO),
      ),
      http.post(`${URL_API}/v1/conta/dois-fatores/ativar`, () => {
        vez += 1;
        return vez === 1
          ? HttpResponse.json(
              { detail: 'Código inválido.', codigo: 'IDENTIDADE_CODIGO_2FA_INVALIDO' },
              { status: 401 },
            )
          : HttpResponse.json(
              {
                detail: 'Comece a ativação de novo.',
                codigo: 'IDENTIDADE_SEGUNDO_FATOR_SEM_CONFIGURACAO',
              },
              { status: 409 },
            );
      }),
    );
    const { usuario } = montar(comDoisFatores(false));
    await usuario.click(screen.getByRole('button', { name: 'Ativar verificação em duas etapas' }));
    await usuario.type(await screen.findByLabelText(/Código do aplicativo/), '000000');
    await usuario.click(screen.getByRole('button', { name: 'Ativar' }));
    expect(await screen.findByText('Código inválido.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Código do aplicativo/)).toHaveFocus();
    await usuario.type(screen.getByLabelText(/Código do aplicativo/), '111111');
    await usuario.click(screen.getByRole('button', { name: 'Ativar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Comece a ativação de novo.');
    expect(
      screen.getByRole('button', { name: 'Ativar verificação em duas etapas' }),
    ).toBeInTheDocument();
  });

  it('2FA já ativa em outra aba recarrega a sessão; cancelar volta ao início', async () => {
    let sessoesPedidas = 0;
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/configuracao`, () =>
        HttpResponse.json(CONFIGURACAO),
      ),
      http.post(`${URL_API}/v1/conta/dois-fatores/ativar`, () =>
        HttpResponse.json(
          { detail: 'x', codigo: 'IDENTIDADE_SEGUNDO_FATOR_JA_ATIVO' },
          { status: 409 },
        ),
      ),
      http.get(`${URL_API}/v1/sessao`, () => {
        sessoesPedidas += 1;
        return HttpResponse.json(comDoisFatores(true));
      }),
    );
    const { usuario } = montar(comDoisFatores(false));
    await usuario.click(screen.getByRole('button', { name: 'Ativar verificação em duas etapas' }));
    await usuario.click(await screen.findByRole('button', { name: 'Cancelar' }));
    await usuario.click(screen.getByRole('button', { name: 'Ativar verificação em duas etapas' }));
    await usuario.type(await screen.findByLabelText(/Código do aplicativo/), '123456');
    await usuario.click(screen.getByRole('button', { name: 'Ativar' }));
    expect(await screen.findByText('Ativa')).toBeInTheDocument();
    expect(sessoesPedidas).toBe(1);
  });

  it('erro ao iniciar a configuração aparece no aviso', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/configuracao`, () =>
        HttpResponse.json({ detail: 'Fora do ar.' }, { status: 503 }),
      ),
    );
    const { usuario } = montar(comDoisFatores(false));
    await usuario.click(screen.getByRole('button', { name: 'Ativar verificação em duas etapas' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Fora do ar.');
  });
});

describe('PaginaSeguranca: 2FA ativa (RF33)', () => {
  it('gera novos códigos com o código do aplicativo', async () => {
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/codigos-recuperacao`, () =>
        HttpResponse.json({ codigosRecuperacao: CODIGOS }),
      ),
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(comDoisFatores(true))),
    );
    const { usuario } = montar(comDoisFatores(true));
    await usuario.click(screen.getByRole('button', { name: 'Gerar novos códigos de recuperação' }));
    const dialogo = await screen.findByRole('dialog', {
      name: 'Gerar novos códigos de recuperação',
    });
    expect(within(dialogo).getByText('Os códigos anteriores deixam de valer.')).toBeInTheDocument();
    await usuario.type(within(dialogo).getByLabelText(/Código do aplicativo/), '123456');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Gerar códigos' }));
    const codigos = await screen.findByRole('dialog', {
      name: 'Guarde seus códigos de recuperação',
    });
    expect(within(codigos).getByText(CODIGOS[0]!)).toBeInTheDocument();
    await usuario.click(within(codigos).getByLabelText('Guardei os códigos em lugar seguro'));
    await usuario.click(within(codigos).getByRole('button', { name: 'Concluir' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('novos códigos: código errado no campo, outro erro no aviso, cancelar fecha', async () => {
    let vez = 0;
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/codigos-recuperacao`, () => {
        vez += 1;
        return vez === 1
          ? HttpResponse.json(
              { detail: 'Código inválido.', codigo: 'IDENTIDADE_CODIGO_2FA_INVALIDO' },
              { status: 401 },
            )
          : HttpResponse.json({ detail: 'Muitas tentativas.' }, { status: 429 });
      }),
    );
    const { usuario } = montar(comDoisFatores(true));
    await usuario.click(screen.getByRole('button', { name: 'Gerar novos códigos de recuperação' }));
    const dialogo = await screen.findByRole('dialog');
    await usuario.type(within(dialogo).getByLabelText(/Código do aplicativo/), '000000');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Gerar códigos' }));
    expect(await within(dialogo).findByText('Código inválido.')).toBeInTheDocument();
    await usuario.type(within(dialogo).getByLabelText(/Código do aplicativo/), '111111');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Gerar códigos' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Muitas tentativas.');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('desativa com código de recuperação e avisa as áreas que deixam de abrir', async () => {
    const exibir = vi.spyOn(toast, 'exibirToast');
    const corpos: unknown[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/desativar`, async ({ request }) => {
        corpos.push(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(comDoisFatores(false))),
    );
    const sessao = comDoisFatores(true);
    sessao.usuario.perfilPlataforma = 'SUPER_ADMIN';
    const { usuario } = montar(sessao);
    await usuario.click(screen.getByRole('button', { name: 'Desativar' }));
    const dialogo = await screen.findByRole('dialog', {
      name: 'Desativar verificação em duas etapas',
    });
    expect(
      within(dialogo).getByText('Equipe, Meta e integrações de Empresa X'),
    ).toBeInTheDocument();
    expect(within(dialogo).getByText('Painel da plataforma')).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Código de recuperação' }));
    await usuario.type(
      within(dialogo).getByLabelText(/Código de recuperação/, { selector: 'input' }),
      'abcde-fghij',
    );
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar' }));
    await vi.waitFor(() => {
      expect(exibir).toHaveBeenCalledWith({
        tom: 'sucesso',
        titulo: MENSAGEM_DOIS_FATORES_DESATIVADA,
      });
    });
    expect(corpos).toEqual([{ codigoRecuperacao: 'ABCDE-FGHIJ' }]);
    expect(await screen.findByText('Inativa')).toBeInTheDocument();
  });

  it('desativação: código errado, 2FA já inativa e outro erro', async () => {
    let vez = 0;
    servidor.use(
      http.post(`${URL_API}/v1/conta/dois-fatores/desativar`, () => {
        vez += 1;
        if (vez === 1) {
          return HttpResponse.json(
            { detail: 'Código inválido.', codigo: 'IDENTIDADE_CODIGO_2FA_INVALIDO' },
            { status: 401 },
          );
        }
        if (vez === 2) return HttpResponse.json({ detail: 'Falhou.' }, { status: 500 });
        return HttpResponse.json(
          { detail: 'x', codigo: 'IDENTIDADE_SEGUNDO_FATOR_INATIVO' },
          { status: 409 },
        );
      }),
      http.get(`${URL_API}/v1/sessao`, () => HttpResponse.json(comDoisFatores(false))),
    );
    const sessao = comDoisFatores(true);
    sessao.organizacoes = [];
    const { usuario } = montar(sessao);
    await usuario.click(screen.getByRole('button', { name: 'Desativar' }));
    const dialogo = await screen.findByRole('dialog');
    expect(within(dialogo).queryByText(/deixarão de abrir/)).toBeNull();
    const campo = within(dialogo).getByLabelText(/Código do aplicativo/);
    await usuario.type(campo, '000000');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar' }));
    expect(await within(dialogo).findByText('Código inválido.')).toBeInTheDocument();
    await usuario.type(campo, '111111');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent('Falhou.');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desativar' }));
    expect(await screen.findByText('Inativa')).toBeInTheDocument();
  });
});
