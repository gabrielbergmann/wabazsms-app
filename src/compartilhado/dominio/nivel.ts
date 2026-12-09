import type { PrecosItensItemNivel } from '@/compartilhado/api/gerado/modelos';

/** Nível do pedido (enum gerado pelo Orval; igual em preços, pedidos e filtros). */
export type Nivel = PrecosItensItemNivel;

export interface ConfigNivel {
  rotulo: string;
  descricao: string;
}

/** Rótulo e descrição de cada nível, sem nome de provedor (ADR-008 do produto). */
export const nivel = {
  BRONZE: { rotulo: 'Bronze', descricao: 'Uma tentativa no provedor mais barato.' },
  SILVER: { rotulo: 'Silver', descricao: 'Troca de provedor se o código não chegar.' },
  GOLD: {
    rotulo: 'Gold',
    descricao: 'Provedor com maior taxa de entrega e troca automática.',
  },
} as const satisfies Record<Nivel, ConfigNivel>;

/** Níveis na ordem em que as telas os oferecem. */
export const NIVEIS = ['BRONZE', 'SILVER', 'GOLD'] as const satisfies readonly Nivel[];
