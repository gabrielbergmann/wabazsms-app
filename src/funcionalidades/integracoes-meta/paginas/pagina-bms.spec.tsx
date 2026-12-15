import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { getObterSessaoAtualQueryKey } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { BmMetaDetalhe, ConfiguracaoMeta } from '@/compartilhado/api/gerado/modelos';
import {
  bmDetalheDeTeste,
  CONFIGURACAO_META_ATIVA,
  CONFIGURACAO_META_DESATIVADA,
  ID_BM,
  ID_BM_2,
  ID_WABA,
  ID_WABA_2,
  ID_WABA_3,
  numeroDeTeste,
  wabaDeTeste,
} from '@/testes/meta';
import { criarClienteTeste, renderizar, sessaoDeTeste } from '@/testes/renderizar';
import { servidor, URL_API } from '@/testes/servidor-msw';
import { TEXTO_META_DESATIVADA } from '../componentes/aviso-meta-desativada';
import { PaginaBms } from './pagina-bms';

const BM_1 = bmDetalheDeTeste({}, [
  wabaDeTeste(),
  wabaDeTeste({
    id: ID_WABA_2,
    nome: 'Cobrança',
    limiteMensagens: 'TIER_10K',
    saude: 'BLOCKED',
    situacaoConta: 'RESTRITA',
    disponivelParaAtivacao: false,
    motivoIndisponivel: 'A WABA está restrita pela Meta.',
  }),
]);
const BM_2 = bmDetalheDeTeste(
  { id: ID_BM_2, nome: 'Filial BM', metaBmId: '555', status: 'EXIGE_REAUTORIZACAO' },
  [wabaDeTeste({ id: ID_WABA_3, bmId: ID_BM_2, nome: 'Filial', saude: 'NOVO_VALOR' })],
);

function simular({
  configuracao = CONFIGURACAO_META_ATIVA,
  bms = [BM_1, BM_2],
}: { configuracao?: ConfiguracaoMeta; bms?: BmMetaDetalhe[] } = {}) {
  const chamadas = { listas: 0 };
  servidor.use(
    http.get(`${URL_API}/v1/meta/configuracao`, () => HttpResponse.json(configuracao)),
    http.get(`${URL_API}/v1/meta/bms`, () => {
      chamadas.listas += 1;
      return HttpResponse.json({
        itens: bms.map(({ wabas: _wabas, ...bm }) => bm),
      });
    }),
    http.get(`${URL_API}/v1/meta/bms/:id`, ({ params }) =>
      HttpResponse.json(bms.find((bm) => bm.id === params.id)),
    ),
    http.get(`${URL_API}/v1/meta/wabas/:id/numeros`, ({ params }) =>
      HttpResponse.json({
        itens: params.id === ID_WABA ? [numeroDeTeste(), numeroDeTeste({ id: 'n-2' })] : [],
      }),
    ),
  );
  return chamadas;
}

function montar(caminho = '/integracoes/bms') {
  const cliente = criarClienteTeste();
  cliente.setQueryData(getObterSessaoAtualQueryKey(), sessaoDeTeste());
  return renderizar(<p>fora</p>, {
    caminho,
    cliente,
    rotasExtras: [
      { path: '/integracoes/bms', element: <PaginaBms /> },
      { path: '/integracoes/bms/:idBm', element: <h1>Detalhe da BM</h1> },
    ],
  });
}

async function linhas() {
  const tabela = await screen.findByRole('table', { name: 'WABAs das contas Meta' });
  return within(tabela).getAllByRole('row').slice(1);
}

describe('PaginaBms (RF13)', () => {
  it('desativada: aviso e nenhuma leitura de BM', async () => {
    const chamadas = simular({ configuracao: CONFIGURACAO_META_DESATIVADA });
    montar();
    expect(await screen.findByText(TEXTO_META_DESATIVADA)).toBeInTheDocument();
    expect(chamadas.listas).toBe(0);
  });

  it('uma linha por WABA com BM, limite, saúde, situação, números e disponibilidade', async () => {
    simular();
    montar();
    expect(
      await screen.findByText('Exige reautorização', { selector: 'div *' }),
    ).toBeInTheDocument();
    const todas = await linhas();
    expect(todas).toHaveLength(3);
    await within(todas[0]!).findByText('2');
    expect(todas[0]).toHaveTextContent('Atendimento');
    expect(todas[0]).toHaveTextContent('Loja Exemplo BM');
    expect(todas[0]).toHaveTextContent('2 mil conversas por dia');
    expect(todas[0]).toHaveTextContent('Disponível');
    expect(todas[1]).toHaveTextContent('Cobrança');
    expect(todas[1]).toHaveTextContent('Sem envio de mensagens');
    expect(todas[1]).toHaveTextContent('Restrita');
    expect(todas[1]).toHaveTextContent('A WABA está restrita pela Meta.');
    expect(todas[2]).toHaveTextContent('Filial BM');
    expect(todas[2]).toHaveTextContent('valor da Meta: NOVO_VALOR');
  });

  it('filtra por BM e por limite pela URL', async () => {
    simular();
    montar(`/integracoes/bms?bm=${ID_BM_2}`);
    await screen.findByRole('button', { name: /BM: Filial BM/ });
    expect(await linhas()).toHaveLength(1);
    expect((await linhas())[0]).toHaveTextContent('Filial');
  });

  it('filtro de limite escolhido no seletor vai para a URL', async () => {
    simular();
    const { usuario, roteador } = montar();
    await linhas();
    await usuario.click(screen.getByRole('button', { name: /^Limite:/ }));
    await usuario.click(await screen.findByRole('radio', { name: '10 mil conversas por dia' }));
    expect(roteador.state.location.search).toBe('?limite=TIER_10K');
    const filtradas = await linhas();
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0]).toHaveTextContent('Cobrança');
  });

  it('clicar na linha abre o detalhe da BM', async () => {
    simular();
    const { usuario, roteador } = montar();
    const [primeira] = await linhas();
    await usuario.click(within(primeira!).getByText('Atendimento'));
    expect(roteador.state.location.pathname).toBe(`/integracoes/bms/${ID_BM}`);
  });

  it('sem BMs mostra "Nenhuma conta conectada"', async () => {
    simular({ bms: [] });
    montar();
    expect(await screen.findByText('Nenhuma conta conectada')).toBeInTheDocument();
  });

  it('filtro sem resultado mostra "Nenhuma WABA encontrada"', async () => {
    simular();
    montar('/integracoes/bms?limite=TIER_100K');
    expect(await screen.findByText('Nenhuma WABA encontrada')).toBeInTheDocument();
  });

  it('erro ao listar aparece na tela', async () => {
    simular();
    servidor.use(
      http.get(`${URL_API}/v1/meta/bms`, () =>
        HttpResponse.json({ detail: 'A Meta está fora do ar.', codigo: 'X' }, { status: 503 }),
      ),
    );
    montar();
    expect(await screen.findByText('A Meta está fora do ar.')).toBeInTheDocument();
  });

  it('erro no detalhe de uma BM aparece acima da tabela', async () => {
    simular({ bms: [BM_1] });
    servidor.use(
      http.get(`${URL_API}/v1/meta/bms/:id`, () =>
        HttpResponse.json({ detail: 'Falhou o detalhe.', codigo: 'X' }, { status: 500 }),
      ),
    );
    montar();
    expect(await screen.findByText('Falhou o detalhe.')).toBeInTheDocument();
  });
});
