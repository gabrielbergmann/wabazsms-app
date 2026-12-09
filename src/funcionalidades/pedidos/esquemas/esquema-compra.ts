import { z } from 'zod';
import type { CriarPedidoEntrada } from '@/compartilhado/api/gerado/modelos';
import { CriarPedidoBody } from '@/compartilhado/api/gerado/zod/pedidos/pedidos.zod';

/** Destino opcional da ativação na WABA (preenchido pela spec 006; ADR-004). */
export const esquemaAtivacaoWaba = CriarPedidoBody.shape.ativacaoWaba.unwrap();
export type AtivacaoWabaCompra = z.infer<typeof esquemaAtivacaoWaba>;

/**
 * Formulário "Comprar número" (RF05 a RF11), derivado do corpo gerado de `POST /v1/pedidos`:
 * o nível, o aceite obrigatório da venda concluída e a ativação na WABA (ou nula).
 */
export const esquemaCompra = z.object({
  nivel: CriarPedidoBody.shape.nivel,
  aceite: z.literal(true, { error: 'Marque o aceite da regra de venda concluída.' }),
  ativacaoWaba: esquemaAtivacaoWaba.nullable(),
});
export type ValoresCompra = z.infer<typeof esquemaCompra>;

/** Estado da tela antes de validar: nada escolhido e aceite desmarcado. */
export interface EstadoCompra {
  nivel: ValoresCompra['nivel'] | null;
  aceite: boolean;
  ativacaoWaba: AtivacaoWabaCompra | null;
}

export const ESTADO_INICIAL_COMPRA: EstadoCompra = {
  nivel: null,
  aceite: false,
  ativacaoWaba: null,
};

/** Corpo do `POST /v1/pedidos`: `ativacaoWaba` só vai quando preenchida (RF11). */
export function corpoDaCompra(valores: ValoresCompra): CriarPedidoEntrada {
  return {
    nivel: valores.nivel,
    aceiteVendaConcluida: true,
    ...(valores.ativacaoWaba !== null && { ativacaoWaba: valores.ativacaoWaba }),
  };
}
