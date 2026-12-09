import { z } from 'zod';
import { ListarPedidosNivel, type ListarPedidosParams } from '@/compartilhado/api/gerado/modelos';
import { separarStatus } from '@/compartilhado/dominio/status-pedido';

/** Itens por página da lista de pedidos (RF24). */
export const TAMANHO_PAGINA_PEDIDOS = 20;

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const diaOuVazio = z.union([z.literal(''), z.string().regex(DIA)]).catch('');

/**
 * Filtros de `/pedidos` na URL (RF25). `status` fica no formato da API (`A,B`), para a URL e a
 * chamada usarem o mesmo texto; `usuario` é o `usuarioId` de quem criou.
 */
export const esquemaFiltrosPedidos = z.object({
  status: z.string().catch(''),
  nivel: z.union([z.literal(''), z.enum(ListarPedidosNivel)]).catch(''),
  de: diaOuVazio,
  ate: diaOuVazio,
  usuario: z.union([z.literal(''), z.uuid()]).catch(''),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type FiltrosPedidos = z.infer<typeof esquemaFiltrosPedidos>;

export const FILTROS_VAZIOS = {
  status: '',
  nivel: '',
  de: '',
  ate: '',
  usuario: '',
} as const satisfies Partial<FiltrosPedidos>;

export function temFiltro(filtros: FiltrosPedidos): boolean {
  return (
    filtros.status !== '' ||
    filtros.nivel !== '' ||
    filtros.de !== '' ||
    filtros.ate !== '' ||
    filtros.usuario !== ''
  );
}

/** Parâmetros de `GET /v1/pedidos` a partir dos filtros da URL. */
export function parametrosDaLista(filtros: FiltrosPedidos): ListarPedidosParams {
  const status = separarStatus(filtros.status);
  return {
    pagina: filtros.pagina,
    tamanho: TAMANHO_PAGINA_PEDIDOS,
    ...(status.length > 0 && { status: status.join(',') }),
    ...(filtros.nivel !== '' && { nivel: filtros.nivel }),
    ...(filtros.de !== '' && { de: filtros.de }),
    ...(filtros.ate !== '' && { ate: filtros.ate }),
    ...(filtros.usuario !== '' && { usuarioId: filtros.usuario }),
  };
}
