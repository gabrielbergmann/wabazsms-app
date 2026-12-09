import {
  Banknote,
  Building2,
  ChartNoAxesCombined,
  Cog,
  FileText,
  Gauge,
  Globe,
  KeyRound,
  LayoutDashboard,
  ListOrdered,
  type LucideIcon,
  Megaphone,
  PlusCircle,
  ReceiptText,
  ScrollText,
  Server,
  ShieldCheck,
  Tags,
  UserCog,
  Users,
  Wallet,
} from 'lucide-react';
import type { Permissao } from '@/compartilhado/dominio/permissoes';

export interface ItemMenu {
  rotulo: string;
  para: string;
  icone: LucideIcon;
  permissao: Permissao;
}

export interface SecaoMenu {
  rotulo: string;
  itens: readonly ItemMenu[];
}

/** Menu lateral (spec 001, "Menu lateral"): só aparece o que o perfil pode usar. */
export const SECOES_MENU: readonly SecaoMenu[] = [
  {
    rotulo: 'Visão geral',
    itens: [{ rotulo: 'Visão geral', para: '/', icone: LayoutDashboard, permissao: 'visaoGeral' }],
  },
  {
    rotulo: 'Números',
    itens: [
      {
        rotulo: 'Comprar número',
        para: '/pedidos/novo',
        icone: PlusCircle,
        permissao: 'comprarNumero',
      },
      { rotulo: 'Meus pedidos', para: '/pedidos', icone: ListOrdered, permissao: 'verPedidos' },
    ],
  },
  {
    rotulo: 'Integrações',
    itens: [
      {
        rotulo: 'Contas Meta',
        para: '/integracoes/contas-meta',
        icone: Megaphone,
        permissao: 'integracoes',
      },
      {
        rotulo: 'Gestão de BMs',
        para: '/integracoes/bms',
        icone: Building2,
        permissao: 'integracoes',
      },
    ],
  },
  {
    rotulo: 'Ferramentas',
    itens: [{ rotulo: 'Landing pages', para: '/landings', icone: FileText, permissao: 'landings' }],
  },
  {
    rotulo: 'Financeiro',
    itens: [
      { rotulo: 'Carteira', para: '/carteira', icone: Wallet, permissao: 'carteira' },
      { rotulo: 'Extrato', para: '/carteira/extrato', icone: ReceiptText, permissao: 'carteira' },
    ],
  },
  {
    rotulo: 'Organização',
    itens: [
      { rotulo: 'Equipe', para: '/organizacao/equipe', icone: Users, permissao: 'organizacao' },
      {
        rotulo: 'API e webhooks',
        para: '/organizacao/api',
        icone: KeyRound,
        permissao: 'organizacao',
      },
      {
        rotulo: 'Configurações',
        para: '/organizacao/configuracoes',
        icone: Cog,
        permissao: 'organizacao',
      },
    ],
  },
  {
    rotulo: 'Plataforma',
    // Spec 008 (RF01): nove entradas; o ajuste e o estorno ficam no detalhe (ADR-002).
    itens: [
      { rotulo: 'Painel', para: '/plataforma', icone: Gauge, permissao: 'plataforma' },
      {
        rotulo: 'Provedores',
        para: '/plataforma/provedores',
        icone: Server,
        permissao: 'plataforma',
      },
      { rotulo: 'Preços', para: '/plataforma/precos', icone: Tags, permissao: 'plataforma' },
      {
        rotulo: 'Organizações',
        para: '/plataforma/organizacoes',
        icone: ShieldCheck,
        permissao: 'plataforma',
      },
      {
        rotulo: 'Usuários',
        para: '/plataforma/usuarios',
        icone: UserCog,
        permissao: 'plataforma',
      },
      {
        rotulo: 'Pedidos',
        para: '/plataforma/pedidos',
        icone: ChartNoAxesCombined,
        permissao: 'plataforma',
      },
      {
        rotulo: 'Recargas',
        para: '/plataforma/recargas',
        icone: Banknote,
        permissao: 'plataforma',
      },
      {
        rotulo: 'Landings',
        para: '/plataforma/landings',
        icone: Globe,
        permissao: 'plataforma',
      },
      {
        rotulo: 'Auditoria',
        para: '/plataforma/auditoria',
        icone: ScrollText,
        permissao: 'plataforma',
      },
    ],
  },
];

/** Item ativo: o de caminho mais longo que é o atual ou um ancestral dele ("/" só exato). */
export function caminhoItemAtivo(caminhoAtual: string, caminhos: readonly string[]): string | null {
  let melhor: string | null = null;
  for (const caminho of caminhos) {
    const casa =
      caminho === '/'
        ? caminhoAtual === '/'
        : caminhoAtual === caminho || caminhoAtual.startsWith(`${caminho}/`);
    if (casa && (melhor === null || caminho.length > melhor.length)) melhor = caminho;
  }
  return melhor;
}
