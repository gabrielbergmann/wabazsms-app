import { HttpResponse } from 'msw/http';
import type {
  CotacaoDolarPlataforma,
  LancamentoPlataforma,
  LandingPlataformaDetalhe,
  LandingPlataformaResumo,
  OrganizacaoPlataformaDetalhe,
  OrganizacaoPlataformaResumo,
  PainelPlataforma,
  PedidoPlataformaDetalhe,
  PedidoPlataformaResumo,
  ProvedorPlataforma,
  RecargaPlataforma,
  RegistroAuditoriaPlataforma,
  SessaoAtual,
  UsuarioPlataformaDetalhe,
  UsuarioPlataformaResumo,
} from '@/compartilhado/api/gerado/modelos';
import { sessaoDeTeste } from './renderizar';

export const ID_ORGANIZACAO = '0193a3f2-1111-7000-8000-000000000001';
export const ID_USUARIO = '0193a3f2-2222-7000-8000-000000000001';
export const ID_PEDIDO_PLATAFORMA = '0193a3f2-6666-7000-8000-000000000001';
export const ID_RECARGA_PLATAFORMA = '0193a3f2-7777-7000-8000-000000000001';
export const ID_LANDING = '0193a3f2-8888-7000-8000-000000000001';
export const ID_AUDITORIA = '0193a3f2-9999-7000-8000-000000000001';
export const ID_ATOR = '0193a1b2-0000-7000-8000-0000000000aa';

type PermissaoPlataforma = SessaoAtual['usuario']['permissoesPlataforma'][number];

export const TODAS_PERMISSOES_PLATAFORMA: readonly PermissaoPlataforma[] = [
  'plataforma:ler',
  'plataforma:configurar',
  'plataforma:financeiro',
  'plataforma:moderar',
];

/** Usuário só da plataforma (sem organização), com a 2FA ativa e as permissões dadas. */
export function sessaoPlataforma({
  perfil = 'SUPER_ADMIN',
  permissoes = TODAS_PERMISSOES_PLATAFORMA,
  doisFatoresAtivo = true,
}: {
  perfil?: 'SUPER_ADMIN' | 'SUPORTE';
  permissoes?: readonly PermissaoPlataforma[];
  doisFatoresAtivo?: boolean;
} = {}): SessaoAtual {
  const base = sessaoDeTeste({ organizacaoAtiva: null, organizacoes: [] });
  return {
    ...base,
    usuario: {
      ...base.usuario,
      perfilPlataforma: perfil,
      doisFatoresAtivo,
      permissoesPlataforma: [...permissoes],
    },
  };
}

/** Problem Details da API com código e rastreio. */
export function problema(status: number, codigo: string, detail: string, extras = {}) {
  return HttpResponse.json(
    { detail, codigo, rastreio: 'r-plataforma', ...extras },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );
}

export function pagina<Item>(itens: Item[], total = itens.length) {
  return { itens, pagina: 1, tamanho: 20, total };
}

export function painelDeTeste(alteracoes: Partial<PainelPlataforma> = {}): PainelPlataforma {
  return {
    periodo: { de: '2026-11-09T03:00:00.000Z', ate: '2026-12-09T03:00:00.000Z' },
    financeiro: {
      receitaPedidosCentavos: 1_250_000,
      receitaLandingsCentavos: 42_000,
      estornosCentavos: 3_900,
      estornosPedidosCentavos: 3_900,
      receitaLiquidaCentavos: 1_288_100,
      custoProvedoresCentavos: 610_000,
      margemCentavos: 636_100,
      margemBps: 5_088,
      ajustesCreditoCentavos: 5_000,
      ajustesDebitoCentavos: 0,
    },
    pedidos: { total: 1_100, concluidos: 900, expirados: 120, cancelados: 60, emAndamento: 20 },
    recargas: { quantidade: 42, valorCentavos: 2_100_000 },
    provedores: [
      {
        id: '0193a3f2-aaaa-7000-8000-000000000001',
        identificador: 'SMS24H',
        nome: 'SMS24h',
        ativo: true,
        foraDoRoteamentoAte: null,
        tentativas: 1_000,
        sucessos: 880,
        taxaEntregaBps: 8_800,
        tempoMedioAteCodigoSegundos: 72,
        custoCentavos: 400_000,
        saldoCentavos: 150_000,
        saldoAtualizadoEm: '2026-12-08T12:00:00.000Z',
      },
      {
        id: '0193a3f2-aaaa-7000-8000-000000000002',
        identificador: 'SVN',
        nome: 'SVN',
        ativo: true,
        foraDoRoteamentoAte: '2026-12-08T15:00:00.000Z',
        tentativas: 0,
        sucessos: 0,
        taxaEntregaBps: 0,
        tempoMedioAteCodigoSegundos: null,
        custoCentavos: 0,
        saldoCentavos: null,
        saldoAtualizadoEm: null,
      },
    ],
    cotacaoDolar: {
      valor: '5.4321',
      referenciaEm: '2026-12-03',
      origem: 'REGISTRADA',
      desatualizada: false,
    },
    ...alteracoes,
  };
}

export function provedorDeTeste(alteracoes: Partial<ProvedorPlataforma> = {}): ProvedorPlataforma {
  return {
    id: '0193a3f2-aaaa-7000-8000-000000000001',
    identificador: 'SMS24H',
    nome: 'SMS24h',
    configurado: true,
    ativo: true,
    prioridade: 10,
    credenciaisConfiguradas: true,
    saldo: {
      valorCentavos: 2_500,
      moeda: 'USD',
      valorBrlCentavos: 13_580,
      lidoEm: '2026-12-08T12:00:00.000Z',
    },
    foraDoRoteamentoAte: null,
    motivoRetirada: null,
    taxaEntrega: { percentual: 88, amostra: 1_000, origem: 'MEDIDA' },
    ...alteracoes,
  };
}

export function cotacaoDeTeste(
  alteracoes: Partial<CotacaoDolarPlataforma> = {},
): CotacaoDolarPlataforma {
  return {
    valor: '5.4321',
    referenciaEm: '2026-12-03',
    origem: 'REGISTRADA',
    desatualizada: false,
    ...alteracoes,
  };
}

export function organizacaoResumoDeTeste(
  alteracoes: Partial<OrganizacaoPlataformaResumo> = {},
): OrganizacaoPlataformaResumo {
  return {
    id: ID_ORGANIZACAO,
    nome: 'Empresa X',
    documento: { tipo: 'CNPJ', numero: '**.***.***/0001-**' },
    emailContato: 'contato@empresa.com.br',
    telefone: '+55119****0000',
    status: 'ATIVA',
    bloqueadaEm: null,
    bloqueioMotivo: null,
    criadoEm: '2026-11-01T12:00:00.000Z',
    ...alteracoes,
  };
}

export function organizacaoDetalheDeTeste(
  alteracoes: Partial<OrganizacaoPlataformaDetalhe> = {},
): OrganizacaoPlataformaDetalhe {
  return {
    ...organizacaoResumoDeTeste(),
    atualizadoEm: '2026-12-01T12:00:00.000Z',
    membros: [
      {
        usuarioId: ID_USUARIO,
        nome: 'Bruno Lima',
        email: 'bruno@empresa.com.br',
        perfil: 'ADMIN',
        status: 'ATIVO',
        ultimoAcessoEm: '2026-12-07T12:00:00.000Z',
        criadoEm: '2026-11-01T12:00:00.000Z',
      },
    ],
    totalMembros: 1,
    saldo: { disponivelCentavos: 10_000, reservadoCentavos: 1_300 },
    contagens: { pedidosEmAndamento: 2, bms: 1, landings: 3, chavesApiAtivas: 1 },
    ...alteracoes,
  };
}

export function lancamentoPlataformaDeTeste(
  alteracoes: Partial<LancamentoPlataforma> = {},
): LancamentoPlataforma {
  return {
    id: '0193a3f2-4444-7000-8000-000000000001',
    tipo: 'AJUSTE',
    valorCentavos: 5_000,
    efeitoDisponivelCentavos: 5_000,
    efeitoReservadoCentavos: 0,
    saldoDisponivelAposCentavos: 10_000,
    saldoReservadoAposCentavos: 0,
    referencia: { tipo: 'AJUSTE', id: '0193a3f2-5555-7000-8000-000000000001' },
    descricao: 'Ajuste da plataforma',
    motivo: 'Crédito de cortesia combinado',
    autor: { tipo: 'USUARIO', id: ID_ATOR },
    criadoEm: '2026-12-03T13:05:00.000Z',
    ...alteracoes,
  };
}

export function usuarioResumoDeTeste(
  alteracoes: Partial<UsuarioPlataformaResumo> = {},
): UsuarioPlataformaResumo {
  return {
    id: ID_USUARIO,
    nome: 'Bruno Lima',
    email: 'b***@empresa.com.br',
    documento: { tipo: 'CPF', numero: '***.***.***-**' },
    emailConfirmado: true,
    doisFatoresAtivo: false,
    status: 'ATIVO',
    perfilPlataforma: null,
    ultimoLoginEm: '2026-12-07T12:00:00.000Z',
    bloqueadoEm: null,
    bloqueioMotivo: null,
    criadoEm: '2026-11-01T12:00:00.000Z',
    ...alteracoes,
  };
}

export function usuarioDetalheDeTeste(
  alteracoes: Partial<UsuarioPlataformaDetalhe> = {},
): UsuarioPlataformaDetalhe {
  return {
    ...usuarioResumoDeTeste(),
    organizacoes: [
      { organizacaoId: ID_ORGANIZACAO, nome: 'Empresa X', perfil: 'ADMIN', status: 'ATIVA' },
    ],
    ...alteracoes,
  };
}

export function pedidoResumoDeTeste(
  alteracoes: Partial<PedidoPlataformaResumo> = {},
): PedidoPlataformaResumo {
  return {
    id: ID_PEDIDO_PLATAFORMA,
    organizacao: { id: ID_ORGANIZACAO, nome: 'Empresa X' },
    nivel: 'SILVER',
    status: 'CONCLUIDO',
    precoCentavos: 1_500,
    valorCapturadoCentavos: 1_500,
    estornadoCentavos: 500,
    custoCentavos: 600,
    margemCentavos: 400,
    provedorFinal: {
      id: '0193a3f2-aaaa-7000-8000-000000000001',
      identificador: 'SMS24H',
      nome: 'SMS24h',
    },
    tentativas: 1,
    criadoEm: '2026-12-03T13:00:00.000Z',
    finalizadoEm: '2026-12-03T13:02:00.000Z',
    ...alteracoes,
  };
}

export function pedidoDetalheDeTeste(
  alteracoes: Partial<PedidoPlataformaDetalhe> = {},
): PedidoPlataformaDetalhe {
  return {
    ...pedidoResumoDeTeste(),
    criadoPor: { usuarioId: ID_USUARIO, nome: 'Bruno Lima' },
    origem: 'APP',
    motivoCancelamento: null,
    numeroTelefone: '+5511999990000',
    tentativaAtual: 1,
    tentativasMaximas: 3,
    janelaExpiraEm: '2026-12-03T13:20:00.000Z',
    codigoRecebidoEm: '2026-12-03T13:01:12.000Z',
    estornadoEm: '2026-12-04T10:00:00.000Z',
    atualizadoEm: '2026-12-04T10:00:00.000Z',
    linhaDoTempo: [
      { tipo: 'CRIADO', ocorridoEm: '2026-12-03T13:00:00.000Z', descricao: 'Pedido criado' },
    ],
    historicoTentativas: [
      {
        id: '0193a3f2-bbbb-7000-8000-000000000001',
        ordem: 1,
        provedor: 'SMS24h',
        status: 'CONCLUIDA',
        motivoEncerramento: null,
        motivoFalha: null,
        numeroTelefone: '+5511999990000',
        operadora: 'Vivo',
        custoCentavos: 110,
        custoMoeda: 'USD',
        cotacao: '5.4321',
        custoBrlCentavos: 600,
        custoAdicionalBrlCentavos: 0,
        recebeuCodigo: true,
        codigoRecebidoEm: '2026-12-03T13:01:12.000Z',
        criadoEm: '2026-12-03T13:00:01.000Z',
        finalizadaEm: '2026-12-03T13:01:12.000Z',
      },
    ],
    lancamentos: [
      lancamentoPlataformaDeTeste({
        tipo: 'CAPTURA',
        referencia: { tipo: 'PEDIDO', id: ID_PEDIDO_PLATAFORMA },
        descricao: 'Compra de número Silver',
        motivo: null,
      }),
    ],
    ativacaoWaba: null,
    ...alteracoes,
  };
}

export function recargaPlataformaDeTeste(
  alteracoes: Partial<RecargaPlataforma> = {},
): RecargaPlataforma {
  return {
    id: ID_RECARGA_PLATAFORMA,
    organizacaoId: ID_ORGANIZACAO,
    usuarioId: ID_USUARIO,
    valorCentavos: 5_000,
    status: 'EM_ANALISE',
    adaptador: 'MERCADO_PAGO',
    expiraEm: null,
    confirmadaEm: null,
    valorPagoCentavos: 4_900,
    criadoEm: '2026-12-03T13:00:00.000Z',
    ...alteracoes,
  };
}

export function landingResumoDeTeste(
  alteracoes: Partial<LandingPlataformaResumo> = {},
): LandingPlataformaResumo {
  return {
    id: ID_LANDING,
    organizacaoId: ID_ORGANIZACAO,
    nome: 'Promo de Natal',
    slug: 'promo-natal',
    status: 'PUBLICADA',
    url: 'https://promo-natal.wabaz.site',
    publicadaPrimeiraVezEm: '2026-12-01T12:00:00.000Z',
    venceEm: '2026-12-10T12:00:00.000Z',
    retiradaEm: null,
    retiradaMotivo: null,
    criadoPorUsuarioId: ID_USUARIO,
    criadoEm: '2026-11-30T12:00:00.000Z',
    atualizadoEm: '2026-12-01T12:00:00.000Z',
    ...alteracoes,
  };
}

export function landingDetalheDeTeste(
  alteracoes: Partial<LandingPlataformaDetalhe> = {},
): LandingPlataformaDetalhe {
  return {
    ...landingResumoDeTeste(),
    conteudo: { titulo: 'Promo de Natal' },
    publicacoes: [
      {
        id: '0193a3f2-cccc-7000-8000-000000000001',
        tipo: 'PUBLICACAO',
        prazoHoras: 216,
        precoCentavos: 2_000,
        venceEmAntes: null,
        venceEmDepois: '2026-12-10T12:00:00.000Z',
        criadoPorUsuarioId: ID_USUARIO,
        criadoEm: '2026-12-01T12:00:00.000Z',
      },
    ],
    ...alteracoes,
  };
}

export function registroAuditoriaDeTeste(
  alteracoes: Partial<RegistroAuditoriaPlataforma> = {},
): RegistroAuditoriaPlataforma {
  return {
    id: ID_AUDITORIA,
    ocorridoEm: '2026-12-03T13:05:00.000Z',
    acao: 'carteira.ajuste_manual',
    atorTipo: 'USUARIO',
    atorId: ID_ATOR,
    organizacaoId: ID_ORGANIZACAO,
    recursoTipo: 'carteira',
    recursoId: ID_ORGANIZACAO,
    ip: '203.0.113.10',
    rastreio: 'r-auditoria',
    dados: { valorCentavos: 5_000, motivo: 'Crédito de cortesia combinado' },
    ...alteracoes,
  };
}
