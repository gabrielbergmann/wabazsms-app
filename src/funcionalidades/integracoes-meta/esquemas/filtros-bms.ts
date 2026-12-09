import { z } from 'zod';

/** Filtros de `/integracoes/bms` na URL (RF13): `?bm=` (id da BM) e `?limite=` (texto da Meta). */
export const esquemaFiltrosBms = z.object({
  bm: z.string().catch(''),
  limite: z.string().catch(''),
});
export type FiltrosBms = z.infer<typeof esquemaFiltrosBms>;
