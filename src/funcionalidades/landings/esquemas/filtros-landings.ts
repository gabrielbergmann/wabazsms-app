import { z } from 'zod';
import {
  ListarLandingsStatus,
  type ListarLandingsParams,
} from '@/compartilhado/api/gerado/modelos';
import { listarLandingsQueryTamanhoDefault } from '@/compartilhado/api/gerado/zod/landings/landings.zod';

/** Itens por página da lista (RNF05): o padrão do contrato, 20. */
export const TAMANHO_PAGINA_LANDINGS = listarLandingsQueryTamanhoDefault;

/** Filtros de `/landings` na URL (RF01): status e página. */
export const esquemaFiltrosLandings = z.object({
  status: z.union([z.literal(''), z.enum(ListarLandingsStatus)]).catch(''),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type FiltrosLandings = z.infer<typeof esquemaFiltrosLandings>;

/** Parâmetros de `GET /v1/landings` a partir dos filtros da URL. */
export function parametrosDaLista(filtros: FiltrosLandings): ListarLandingsParams {
  return {
    pagina: filtros.pagina,
    tamanho: TAMANHO_PAGINA_LANDINGS,
    ...(filtros.status !== '' && { status: filtros.status }),
  };
}
