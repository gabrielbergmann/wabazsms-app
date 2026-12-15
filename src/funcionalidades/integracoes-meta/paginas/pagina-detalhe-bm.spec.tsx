import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { BmMetaDetalhe } from '@/compartilhado/api/gerado/modelos';
import {
  bmDetalheDeTeste,
  CONFIGURACAO_META_ATIVA,
  CONFIGURACAO_META_DESATIVADA,
  ID_BM,
  numeroDeTeste,
  wabaDeTeste,
} from '@/testes/meta';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_META_DESATIVADA } from '../componentes/aviso-meta-desativada';
import { AVISO_REAUTORIZAR } from '../componentes/cartao-bm';
import { PaginaDetalheBm } from './pagina-detalhe-bm';

function simular(
  bm: BmMetaDetalhe | (() => Response) = bmDetalheDeTeste(),
  configuracao = CONFIGURACAO_META_ATIVA,
) {
  servidor.use(
    http.get(`${URL_API}/v1/meta/configuracao`, () => HttpResponse.json(configuracao)),
    http.get(`${URL_API}/v1/meta/bms/:id`, () =>
      typeof bm === 'function' ? bm() : HttpResponse.json(bm),
    ),
    http.get(`${URL_API}/v1/meta/wabas/:id/numeros`, () =>
      HttpResponse.json({
        itens: [
          numeroDeTeste(),
          numeroDeTeste({
            id: 'n-2',
            numeroExibicao: '+55 11 90000-0000',
            nomeVerificado: null,
            nomeSolicitado: 'Loja Nova',
            statusNome: 'PENDING_REVIEW',
            qualidade: 'PURPLE',
            status: 'FLAGGED',
          }),
        ],
      }),
    ),
  );
}

function montar(id = ID_BM) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho: `/integracoes/bms/${id}`,
    cliente,
    rotasExtras: [{ path: '/integracoes/bms/:idBm', element: <PaginaDetalheBm /> }],
  });
}

describe('PaginaDetalheBm (RF14, RF15)', () => {
  it('mostra os dados da BM e, por WABA, a tabela de números com rótulos traduzidos', async () => {
    simular();
    montar();
    expect(await screen.findByRole('heading', { level: 1, name: 'Loja Exemplo BM' })).toBeVisible();
    expect(screen.getByText('111111111111111')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Atendimento' })).toBeInTheDocument();
    const tabela = await screen.findByRole('table', { name: 'Números da WABA Atendimento' });
    const [, primeira, segunda] = within(tabela).getAllByRole('row');
    expect(primeira).toHaveTextContent('+55 11 98842-7310');
    expect(primeira).toHaveTextContent('Loja Exemplo');
    expect(primeira).toHaveTextContent('Aprovado');
    expect(primeira).toHaveTextContent('Alta');
    expect(primeira).toHaveTextContent('Conectado');
    expect(segunda).toHaveTextContent('Loja Nova');
    expect(segunda).toHaveTextContent('Em análise');
    expect(segunda).toHaveTextContent('Desconhecida');
    expect(segunda).toHaveTextContent('valor da Meta: PURPLE');
    expect(segunda).toHaveTextContent('Sinalizado');
  });

  it('BM que exige reautorização e com erro de sincronização avisa', async () => {
    simular(
      bmDetalheDeTeste({
        status: 'EXIGE_REAUTORIZACAO',
        erroSincronizacao: 'A Meta recusou o token.',
        ultimaSincronizacaoEm: null,
        maxNumeros: null,
      }),
    );
    montar();
    expect(await screen.findByText(AVISO_REAUTORIZAR)).toBeInTheDocument();
    expect(screen.getByText('A Meta recusou o token.')).toBeInTheDocument();
    expect(screen.getByText('Ainda não sincronizada')).toBeInTheDocument();
  });

  it('(RF14b) sem WABAs mostra como criar a conta na Meta e sincroniza', async () => {
    simular(bmDetalheDeTeste({}, []));
    const sincronizadas: string[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/meta/bms/:id/sincronizar`, ({ params }) => {
        sincronizadas.push(String(params.id));
        return HttpResponse.json(
          { sincronizacaoSolicitadaEm: '2026-12-15T15:00:00.000Z' },
          { status: 202 },
        );
      }),
    );
    montar();
    expect(await screen.findByText('Sem contas de WhatsApp nesta BM')).toBeInTheDocument();
    const criar = screen.getByRole('link', { name: 'Criar conta na Meta' });
    expect(criar).toHaveAttribute(
      'href',
      'https://business.facebook.com/latest/settings/whatsapp_account?business_id=111111111111111',
    );
    expect(criar).toHaveAttribute('target', '_blank');
    expect(criar).toHaveAttribute('rel', 'noopener noreferrer');
    const passos = screen.getByRole('list', { name: 'Como criar a conta do WhatsApp' });
    expect(within(passos).getAllByRole('listitem')).toHaveLength(5);
    expect(passos).toHaveTextContent('você não precisa de um número seu agora');
    expect(passos).toHaveTextContent('todas as contas do WhatsApp atuais e futuras');
    expect(within(passos).getByRole('link', { name: 'Contas Meta' })).toHaveAttribute(
      'href',
      '/integracoes/contas-meta',
    );

    const sincronizar = screen.getByRole('button', { name: 'Sincronizar Loja Exemplo BM' });
    await userEvent.click(sincronizar);
    await vi.waitFor(() => {
      expect(sincronizadas).toEqual([ID_BM]);
      expect(sincronizar).toBeDisabled();
    });
  });

  it('(RF14c) BM com WABAs: "Adicionar WABA" abre os passos, sincroniza e fecha', async () => {
    simular();
    const sincronizadas: string[] = [];
    servidor.use(
      http.post(`${URL_API}/v1/meta/bms/:id/sincronizar`, ({ params }) => {
        sincronizadas.push(String(params.id));
        return HttpResponse.json(
          { sincronizacaoSolicitadaEm: '2026-12-15T15:00:00.000Z' },
          { status: 202 },
        );
      }),
    );
    montar();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Adicionar WABA em Loja Exemplo BM' }),
    );
    const janela = await screen.findByRole('dialog', { name: 'Adicionar WABA' });
    expect(within(janela).getByRole('link', { name: 'Criar conta na Meta' })).toHaveAttribute(
      'href',
      'https://business.facebook.com/latest/settings/whatsapp_account?business_id=111111111111111',
    );
    expect(within(janela).getAllByRole('listitem')).toHaveLength(5);

    await userEvent.click(
      within(janela).getByRole('button', { name: 'Sincronizar Loja Exemplo BM' }),
    );
    await vi.waitFor(() => {
      expect(sincronizadas).toEqual([ID_BM]);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    // A espera continua na tela depois que a janela fecha.
    expect(screen.getByRole('button', { name: 'Sincronizar Loja Exemplo BM' })).toBeDisabled();
  });

  it('(RF14c) BM que exige reautorização não oferece "Adicionar WABA"', async () => {
    simular(bmDetalheDeTeste({ status: 'EXIGE_REAUTORIZACAO' }));
    montar();
    expect(
      await screen.findByRole('button', { name: 'Sincronizar Loja Exemplo BM' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Adicionar WABA/ })).not.toBeInTheDocument();
  });

  it('WABA indisponível mostra o motivo', async () => {
    simular(
      bmDetalheDeTeste({}, [
        wabaDeTeste({ disponivelParaAtivacao: false, motivoIndisponivel: 'Limite de números.' }),
      ]),
    );
    montar();
    expect(await screen.findByText('Limite de números.')).toBeInTheDocument();
  });

  it('(RF14a) WABA sem envio de mensagens mostra o motivo e a solução da Meta', async () => {
    const motivo = {
      entidade: 'BUSINESS',
      codigo: 1,
      descricao: 'Motivo fictício.',
      solucao: 'Solução fictícia.',
    };
    simular(bmDetalheDeTeste({}, [wabaDeTeste({ saude: 'BLOCKED', motivosSaude: [motivo] })]));
    montar();
    expect(await screen.findByText('Sem envio de mensagens')).toBeInTheDocument();
    expect(screen.getByText('Motivo fictício. Solução fictícia.')).toBeInTheDocument();
  });

  it('404 mostra "Conta Meta não encontrada" com o caminho de volta', async () => {
    simular(() =>
      HttpResponse.json(
        { detail: 'Conta Meta não encontrada.', codigo: 'META_BM_NAO_ENCONTRADA' },
        { status: 404 },
      ),
    );
    montar('0193a3f2-4444-7000-8000-0000000000ff');
    expect(await screen.findByText('Conta Meta não encontrada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para a Gestão de BMs' })).toHaveAttribute(
      'href',
      '/integracoes/bms',
    );
  });

  it('outro erro aparece no aviso', async () => {
    simular(() => HttpResponse.json({ detail: 'Falhou.', codigo: 'X' }, { status: 500 }));
    montar();
    expect(await screen.findByText('Falhou.')).toBeInTheDocument();
  });

  it('erro nos números aparece no cartão da WABA', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/meta/wabas/:id/numeros`, () =>
        HttpResponse.json({ detail: 'Números indisponíveis.', codigo: 'X' }, { status: 503 }),
      ),
    );
    montar();
    expect(await screen.findByText('Números indisponíveis.')).toBeInTheDocument();
  });

  it('desativada mostra o aviso', async () => {
    simular(bmDetalheDeTeste(), CONFIGURACAO_META_DESATIVADA);
    montar();
    expect(await screen.findByText(TEXTO_META_DESATIVADA)).toBeInTheDocument();
  });
});
