import { ErroApi } from '@/compartilhado/api/erro-api';
import type {
  ChaveApiEscoposItem,
  ChaveApiSituacao,
  EntregaWebhookResumoStatus,
  EntregaWebhookResumoTipoEvento,
  WebhookEventosItem,
} from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/**
 * Mapas de chaves de API e webhooks (spec 005, "Rótulos"). Ficam na funcionalidade porque só
 * `/organizacao/api` os usa.
 */
export const escopoChaveApi = {
  NUMEROS_COMPRAR: 'Comprar números, cancelar e pedir novo SMS',
  PEDIDOS_LER: 'Consultar pedidos',
  CARTEIRA_LER: 'Consultar saldo',
} as const satisfies Record<ChaveApiEscoposItem, string>;

/** Escopos na ordem em que o formulário os oferece. */
export const ESCOPOS_CHAVE_API = Object.keys(escopoChaveApi) as ChaveApiEscoposItem[];

export const situacaoChaveApi = {
  ATIVA: { rotulo: 'Ativa', tom: 'sucesso' },
  REVOGADA: { rotulo: 'Revogada', tom: 'neutro' },
} as const satisfies Record<ChaveApiSituacao, ConfigSelo>;

/** Eventos de webhook; `webhook.teste` só aparece nas entregas. */
export const eventoWebhook = {
  'pedido.numero_obtido': 'Número obtido',
  'pedido.codigo_recebido': 'Código recebido',
  'pedido.cancelado': 'Pedido cancelado',
  'pedido.expirado': 'Pedido expirado',
  'carteira.recarga_confirmada': 'Recarga confirmada',
  'webhook.teste': 'Teste',
} as const satisfies Record<EntregaWebhookResumoTipoEvento, string>;

/** Eventos que um webhook pode assinar, na ordem do formulário. */
export const EVENTOS_WEBHOOK = [
  'pedido.numero_obtido',
  'pedido.codigo_recebido',
  'pedido.cancelado',
  'pedido.expirado',
  'carteira.recarga_confirmada',
] as const satisfies readonly WebhookEventosItem[];

export const situacaoWebhook = {
  ativo: { rotulo: 'Ativo', tom: 'sucesso' },
  inativo: { rotulo: 'Inativo', tom: 'neutro' },
} as const satisfies Record<'ativo' | 'inativo', ConfigSelo>;

export function configSituacaoWebhook(ativo: boolean): ConfigSelo {
  return ativo ? situacaoWebhook.ativo : situacaoWebhook.inativo;
}

export const statusEntrega = {
  PENDENTE: { rotulo: 'Pendente', tom: 'alerta', pulsar: true },
  ENTREGUE: { rotulo: 'Entregue', tom: 'sucesso' },
  FALHOU: { rotulo: 'Falhou', tom: 'erro' },
} as const satisfies Record<EntregaWebhookResumoStatus, ConfigSelo>;

/** "N entregas seguidas falharam." (RF30). */
export function textoFalhasSeguidas(quantidade: number): string {
  return quantidade === 1
    ? '1 entrega seguida falhou.'
    : `${quantidade} entregas seguidas falharam.`;
}

/**
 * Corpo enviado na entrega, para exibir como texto (ADR-007): JSON válido sai indentado; o que
 * não for JSON sai como veio.
 */
export function formatarCorpoEntrega(corpo: string): string {
  try {
    return JSON.stringify(JSON.parse(corpo) as unknown, null, 2);
  } catch {
    // Não é JSON: mostra o texto original, sem reformatar.
    return corpo;
  }
}

/** Chave, webhook ou entrega que sumiu por outro caminho: avisa e recarrega a lista. */
const CODIGOS_NAO_ENCONTRADO: readonly string[] = [
  'API_CHAVE_NAO_ENCONTRADA',
  'WEBHOOK_NAO_ENCONTRADO',
  'WEBHOOK_ENTREGA_NAO_ENCONTRADA',
];

export function recursoSumiu(erro: unknown): erro is ErroApi {
  return erro instanceof ErroApi && CODIGOS_NAO_ENCONTRADO.includes(erro.codigo);
}

/** 404 do webhook, ou id que nem é UUID (a API responde 400 na validação do caminho). */
export function webhookNaoEncontrado(erro: unknown): boolean {
  return erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
}
