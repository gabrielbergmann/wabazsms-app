import { z } from 'zod';
import {
  ListarEntregasWebhookStatus,
  ListarEntregasWebhookTipoEvento,
  type ListarEntregasWebhookParams,
} from '@/compartilhado/api/gerado/modelos';

/** Aba ativa de `/organizacao/api` na URL (`?aba=`), pelo `useFiltrosUrl`. */
export const esquemaFiltrosApi = z.object({
  aba: z.enum(['chaves', 'webhooks']).catch('chaves'),
});
export type FiltrosApi = z.infer<typeof esquemaFiltrosApi>;

/** Itens por página da lista de entregas (RF36). */
export const TAMANHO_PAGINA_ENTREGAS = 20;

/** Filtros das entregas do webhook na URL (RF36): status, tipo de evento e página. */
export const esquemaFiltrosEntregas = z.object({
  status: z.union([z.literal(''), z.enum(ListarEntregasWebhookStatus)]).catch(''),
  tipoEvento: z.union([z.literal(''), z.enum(ListarEntregasWebhookTipoEvento)]).catch(''),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type FiltrosEntregas = z.infer<typeof esquemaFiltrosEntregas>;

export function temFiltroEntregas(filtros: FiltrosEntregas): boolean {
  return filtros.status !== '' || filtros.tipoEvento !== '';
}

/** Parâmetros de `GET /v1/integracoes/webhooks/{id}/entregas`. */
export function parametrosEntregas(filtros: FiltrosEntregas): ListarEntregasWebhookParams {
  return {
    pagina: filtros.pagina,
    tamanho: TAMANHO_PAGINA_ENTREGAS,
    ...(filtros.status !== '' && { status: filtros.status }),
    ...(filtros.tipoEvento !== '' && { tipoEvento: filtros.tipoEvento }),
  };
}
