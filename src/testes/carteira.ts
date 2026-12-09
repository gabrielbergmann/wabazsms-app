import type {
  CarteiraResumo,
  Lancamento,
  PaginaLancamentos,
  PaginaRecargas,
  Recarga,
} from '@/compartilhado/api/gerado/modelos';

export const ID_RECARGA = '0193a3f2-3333-7000-8000-000000000001';
export const ID_LANCAMENTO = '0193a3f2-4444-7000-8000-000000000001';

/** Carteira com os limites da spec 004 da API (R$ 10,00 a R$ 2.000,00) e Termos "2026-11". */
export function resumoCarteiraDeTeste(alteracoes: Partial<CarteiraResumo> = {}): CarteiraResumo {
  return {
    saldoDisponivelCentavos: 18_450,
    saldoReservadoCentavos: 1_300,
    termos: {
      versaoAtual: '2026-11',
      url: 'https://wabazsms.test/termos',
      aceitos: true,
    },
    recarga: { minimaCentavos: 1_000, maximaCentavos: 200_000 },
    ...alteracoes,
  };
}

/** Recarga simulada de R$ 50,00, pendente, criada às 13:00 UTC com 30 min de prazo. */
export function recargaDeTeste(alteracoes: Partial<Recarga> = {}): Recarga {
  return {
    id: ID_RECARGA,
    status: 'PENDENTE',
    valorCentavos: 5_000,
    pix: {
      copiaECola: `PIX-SIMULADO-${ID_RECARGA}`,
      qrCodeBase64: null,
      linkPagamento: null,
    },
    expiraEm: '2026-12-03T13:30:00.000Z',
    confirmadaEm: null,
    criadoEm: '2026-12-03T13:00:00.000Z',
    simulavel: true,
    ...alteracoes,
  };
}

/** Crédito de uma recarga de R$ 50,00. */
export function lancamentoDeTeste(alteracoes: Partial<Lancamento> = {}): Lancamento {
  return {
    id: ID_LANCAMENTO,
    tipo: 'CREDITO',
    valorCentavos: 5_000,
    efeitoDisponivelCentavos: 5_000,
    efeitoReservadoCentavos: 0,
    saldoDisponivelAposCentavos: 18_450,
    saldoReservadoAposCentavos: 1_300,
    referencia: { tipo: 'RECARGA', id: ID_RECARGA },
    descricao: 'Recarga via Pix',
    criadoEm: '2026-12-03T13:05:00.000Z',
    ...alteracoes,
  };
}

export function paginaDe<Item>(itens: Item[], tamanho = 20, total = itens.length) {
  return { itens, pagina: 1, tamanho, total };
}

export function paginaLancamentos(itens: Lancamento[], total?: number): PaginaLancamentos {
  return paginaDe(itens, 20, total);
}

export function paginaRecargas(itens: Recarga[], total?: number): PaginaRecargas {
  return paginaDe(itens, 20, total);
}
