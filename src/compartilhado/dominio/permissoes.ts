/*
 * Fonte única de quem vê cada área (spec 001, tabela de rotas; Matriz de permissões do PRD,
 * DP-08). Usada pelas guardas de rota, pelo menu lateral e pelos botões do cabeçalho.
 * É conveniência de navegação: quem autoriza de verdade é a API (403).
 */
import type {
  SessaoAtual,
  SessaoAtualOrganizacaoAtivaPermissoesItem,
  SessaoAtualUsuarioPermissoesPlataformaItem,
} from '@/compartilhado/api/gerado/modelos';
import type { Perfil } from './perfis';

const TODOS: readonly Perfil[] = ['ADMIN', 'OPERADOR', 'FINANCEIRO', 'SUPER_ADMIN', 'SUPORTE'];

export const permissoes = {
  visaoGeral: TODOS,
  comprarNumero: ['ADMIN', 'OPERADOR'],
  verPedidos: ['ADMIN', 'OPERADOR', 'FINANCEIRO'],
  // Telas da Meta: Admin e Operador (`meta:ler`); as ações de `meta:gerenciar` ficam na tela
  // (spec 006, ADR-001).
  integracoes: ['ADMIN', 'OPERADOR'],
  landings: ['ADMIN', 'OPERADOR'],
  carteira: ['ADMIN', 'FINANCEIRO'],
  organizacao: ['ADMIN'],
  conta: TODOS,
  plataforma: ['SUPER_ADMIN', 'SUPORTE'],
} as const satisfies Record<string, readonly Perfil[]>;

export type Permissao = keyof typeof permissoes;

export function temPermissao(perfis: readonly Perfil[], permissao: Permissao): boolean {
  const permitidos: readonly Perfil[] = permissoes[permissao];
  return perfis.some((perfil) => permitidos.includes(perfil));
}

/** Permissão de ação devolvida pela API na `SessaoAtual` (catálogo da spec 003 da API). */
export type PermissaoApi =
  SessaoAtualOrganizacaoAtivaPermissoesItem | SessaoAtualUsuarioPermissoesPlataformaItem;

/**
 * Habilita uma ação pelas permissões que a API diz utilizáveis agora (RF03 da spec 002):
 * `organizacaoAtiva.permissoes` e `usuario.permissoesPlataforma`. Sem a 2FA cumprida, as
 * permissões que a exigem não vêm na lista.
 */
export function temPermissaoApi(
  sessao: SessaoAtual | undefined | null,
  permissao: PermissaoApi,
): boolean {
  if (!sessao) return false;
  const daOrganizacao: readonly string[] = sessao.organizacaoAtiva?.permissoes ?? [];
  const daPlataforma: readonly string[] = sessao.usuario.permissoesPlataforma;
  return daOrganizacao.includes(permissao) || daPlataforma.includes(permissao);
}

/** Dados que cada rota declara em `handle` (título da trilha e permissão exigida). */
export interface DadosRota {
  titulo: string;
  permissao?: Permissao;
  /** Área que exige a verificação em duas etapas (spec 002, RF41). */
  segundoFator?: 'organizacao' | 'plataforma';
}

export function ehDadosRota(valor: unknown): valor is DadosRota {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'titulo' in valor &&
    typeof valor.titulo === 'string'
  );
}
