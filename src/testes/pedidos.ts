import type {
  CarteiraResumo,
  PedidoDetalhe,
  PedidoResumo,
  Precos,
} from '@/compartilhado/api/gerado/modelos';

export const ID_PEDIDO = '0193a3f2-2222-7000-8000-000000000001';

/** Pedido Silver aguardando código, criado às 15:00 UTC com janela de 20 min. */
export function pedidoDeTeste(alteracoes: Partial<PedidoDetalhe> = {}): PedidoDetalhe {
  return {
    id: ID_PEDIDO,
    nivel: 'SILVER',
    status: 'AGUARDANDO_CODIGO',
    motivoCancelamento: null,
    precoCentavos: 1300,
    numeroTelefone: '+5511988427310',
    codigoRecebido: null,
    codigoRecebidoEm: null,
    codigoApagado: false,
    janelaExpiraEm: '2026-12-03T15:20:00.000Z',
    tentativaPrazoEm: '2026-12-03T15:10:00.000Z',
    cancelavelApos: '2026-12-03T15:00:30.000Z',
    podeCancelar: false,
    podeSolicitarNovoSms: false,
    tentativaAtual: 1,
    tentativasMaximas: 2,
    criadoPor: { usuarioId: '0193a1b2-0000-7000-8000-0000000000aa', nome: 'Ana Souza' },
    origem: 'APP',
    ativacaoWaba: null,
    estorno: null,
    linhaDoTempo: [
      {
        tipo: 'CRIADO',
        ocorridoEm: '2026-12-03T15:00:00.000Z',
        descricao: 'Pedido Silver criado.',
      },
      {
        tipo: 'NUMERO_OBTIDO',
        ocorridoEm: '2026-12-03T15:00:01.000Z',
        descricao: 'Número reservado no provedor.',
      },
      {
        tipo: 'AGUARDANDO_CODIGO',
        ocorridoEm: '2026-12-03T15:00:01.000Z',
        descricao: 'Aguardando o SMS.',
      },
    ],
    criadoEm: '2026-12-03T15:00:00.000Z',
    atualizadoEm: '2026-12-03T15:00:01.000Z',
    finalizadoEm: null,
    ...alteracoes,
  };
}

export function resumoDeTeste(alteracoes: Partial<PedidoResumo> = {}): PedidoResumo {
  return {
    id: ID_PEDIDO,
    nivel: 'SILVER',
    status: 'AGUARDANDO_CODIGO',
    precoCentavos: 1300,
    numeroTelefone: '+5511988427310',
    codigoRecebido: null,
    criadoPor: { usuarioId: '0193a1b2-0000-7000-8000-0000000000aa', nome: 'Ana Souza' },
    origem: 'APP',
    criadoEm: '2026-12-03T15:00:00.000Z',
    finalizadoEm: null,
    ...alteracoes,
  };
}

export function precosDeTeste(alteracoes: Partial<Precos> = {}): Precos {
  return {
    itens: [
      {
        nivel: 'BRONZE',
        precoCentavos: 900,
        disponivel: true,
        tentativasMaximas: 1,
        janelaMinutos: 20,
      },
      {
        nivel: 'SILVER',
        precoCentavos: 1300,
        disponivel: true,
        tentativasMaximas: 2,
        janelaMinutos: 20,
      },
      {
        nivel: 'GOLD',
        precoCentavos: 1900,
        disponivel: true,
        tentativasMaximas: 3,
        janelaMinutos: 20,
      },
    ],
    avisoVendaConcluida:
      'Com o código entregue, a venda está concluída e o valor não volta, mesmo que o WhatsApp recuse.',
    ...alteracoes,
  };
}

export function carteiraDeTeste(alteracoes: Partial<CarteiraResumo> = {}): CarteiraResumo {
  return {
    saldoDisponivelCentavos: 18450,
    saldoReservadoCentavos: 1300,
    termos: { versaoAtual: '2026-11', url: '/termos/carteira', aceitos: true },
    recarga: { minimaCentavos: 2000, maximaCentavos: 500000 },
    ...alteracoes,
  };
}
