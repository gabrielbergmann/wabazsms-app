import type {
  AtivacaoWaba,
  BmMeta,
  BmMetaDetalhe,
  ConfiguracaoMeta,
  NumeroWabaMeta,
  WabaMeta,
} from '@/compartilhado/api/gerado/modelos';
import { ID_PEDIDO } from './pedidos';

export const ID_BM = '0193a3f2-4444-7000-8000-000000000001';
export const ID_BM_2 = '0193a3f2-4444-7000-8000-000000000002';
export const ID_WABA = '0193a3f2-3333-7000-8000-000000000001';
export const ID_WABA_2 = '0193a3f2-3333-7000-8000-000000000002';
export const ID_WABA_3 = '0193a3f2-3333-7000-8000-000000000003';
export const ID_ATIVACAO = '0193a3f2-5555-7000-8000-000000000001';

export const CONFIGURACAO_META_ATIVA: ConfiguracaoMeta = { habilitado: true };
export const CONFIGURACAO_META_DESATIVADA: ConfiguracaoMeta = { habilitado: false };

export function bmDeTeste(alteracoes: Partial<BmMeta> = {}): BmMeta {
  return {
    id: ID_BM,
    metaBmId: '111111111111111',
    nome: 'Loja Exemplo BM',
    status: 'CONECTADA',
    limiteMensagens: 'TIER_2K',
    maxNumeros: 2,
    motivoReautorizacao: null,
    conectadaEm: '2026-12-03T12:00:00.000Z',
    ultimaSincronizacaoEm: '2026-12-03T15:00:00.000Z',
    erroSincronizacao: null,
    ...alteracoes,
  };
}

export function wabaDeTeste(alteracoes: Partial<WabaMeta> = {}): WabaMeta {
  return {
    id: ID_WABA,
    bmId: ID_BM,
    metaWabaId: '222222222222222',
    nome: 'Atendimento',
    saude: 'AVAILABLE',
    motivosSaude: [],
    situacaoConta: 'NORMAL',
    limiteMensagens: 'TIER_2K',
    ultimoAlertaTipo: null,
    ultimoAlertaEm: null,
    sincronizadaEm: '2026-12-03T15:00:00.000Z',
    disponivelParaAtivacao: true,
    motivoIndisponivel: null,
    ...alteracoes,
  };
}

export function bmDetalheDeTeste(
  alteracoes: Partial<BmMetaDetalhe> = {},
  wabas: WabaMeta[] = [wabaDeTeste()],
): BmMetaDetalhe {
  return { ...bmDeTeste(), wabas, ...alteracoes };
}

export function numeroDeTeste(alteracoes: Partial<NumeroWabaMeta> = {}): NumeroWabaMeta {
  return {
    id: '0193a3f2-6666-7000-8000-000000000001',
    metaNumeroId: '333333333333333',
    numeroExibicao: '+55 11 98842-7310',
    nomeVerificado: 'Loja Exemplo',
    statusNome: 'APPROVED',
    nomeSolicitado: null,
    decisaoNome: null,
    motivoRecusaNome: null,
    statusVerificacao: 'VERIFIED',
    status: 'CONNECTED',
    qualidade: 'GREEN',
    plataforma: 'CLOUD_API',
    vazao: 'STANDARD',
    saude: 'AVAILABLE',
    limiteMensagens: 'TIER_2K',
    sincronizadoEm: '2026-12-03T15:00:00.000Z',
    ...alteracoes,
  };
}

/** Ativação do pedido de teste em `CODIGO_SOLICITADO`. */
export function ativacaoDeTeste(alteracoes: Partial<AtivacaoWaba> = {}): AtivacaoWaba {
  return {
    id: ID_ATIVACAO,
    pedidoId: ID_PEDIDO,
    wabaId: ID_WABA,
    nomeExibicao: 'Loja Exemplo',
    numeroTelefone: '+5511988427310',
    etapa: 'CODIGO_SOLICITADO',
    status: 'EM_ANDAMENTO',
    temPin: false,
    erro: null,
    etapas: {
      numeroAdicionadoEm: '2026-12-03T15:00:02.000Z',
      codigoSolicitadoEm: '2026-12-03T15:00:03.000Z',
      codigoRecebidoEm: null,
      codigoConfirmadoEm: null,
      registradoEm: null,
      falhouEm: null,
    },
    criadoEm: '2026-12-03T15:00:00.000Z',
    atualizadoEm: '2026-12-03T15:00:03.000Z',
    ...alteracoes,
  };
}
