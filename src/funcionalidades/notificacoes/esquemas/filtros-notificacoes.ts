import { z } from 'zod';
import type { ListarNotificacoesParams } from '@/compartilhado/api/gerado/modelos';

export const TAMANHO_PAGINA_NOTIFICACOES = 20;

/** Filtros de `/notificacoes` na URL (RF29): `apenasNaoLidas=true` e a página. */
export const esquemaFiltrosNotificacoes = z.object({
  apenasNaoLidas: z.union([z.literal(''), z.literal('true')]).catch(''),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type FiltrosNotificacoes = z.infer<typeof esquemaFiltrosNotificacoes>;

/** Parâmetros de `GET /v1/notificacoes`. */
export function parametrosNotificacoes(filtros: FiltrosNotificacoes): ListarNotificacoesParams {
  return {
    pagina: filtros.pagina,
    tamanho: TAMANHO_PAGINA_NOTIFICACOES,
    ...(filtros.apenasNaoLidas === 'true' && { apenasNaoLidas: 'true' }),
  };
}
