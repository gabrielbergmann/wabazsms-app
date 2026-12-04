import type {
  SessaoAtual,
  SessaoAtualOrganizacaoAtivaPerfil,
  SessaoAtualUsuarioPerfilPlataforma,
} from '@/compartilhado/api/gerado/modelos';

export type PerfilOrganizacao = SessaoAtualOrganizacaoAtivaPerfil;
export type PerfilPlataforma = NonNullable<SessaoAtualUsuarioPerfilPlataforma>;
export type Perfil = PerfilOrganizacao | PerfilPlataforma;

export const rotuloPerfil = {
  ADMIN: 'Administrador',
  OPERADOR: 'Operador',
  FINANCEIRO: 'Financeiro',
  SUPER_ADMIN: 'Super Admin',
  SUPORTE: 'Suporte',
} as const satisfies Record<Perfil, string>;

/**
 * O que cada perfil da organização faz (textos do protótipo, com "pedidos" no lugar de
 * "ativações"; ADR-004 da spec 005). Usado no convite e na troca de perfil.
 */
export const descricaoPerfil = {
  ADMIN: 'Acesso total, incluindo equipe, integrações e financeiro.',
  OPERADOR: 'Cria e acompanha pedidos, sem acesso financeiro.',
  FINANCEIRO: 'Gerencia carteira e extrato, sem comprar números.',
} as const satisfies Record<PerfilOrganizacao, string>;

/** Perfis da organização na ordem em que as telas os oferecem. */
export const PERFIS_ORGANIZACAO = [
  'ADMIN',
  'OPERADOR',
  'FINANCEIRO',
] as const satisfies readonly PerfilOrganizacao[];

/** Perfis que valem agora: o da organização ativa e, se houver, o da plataforma. */
export function perfisDaSessao(sessao: SessaoAtual | undefined | null): Perfil[] {
  if (!sessao) return [];
  const perfis: Perfil[] = [];
  if (sessao.organizacaoAtiva) perfis.push(sessao.organizacaoAtiva.perfil);
  if (sessao.usuario.perfilPlataforma) perfis.push(sessao.usuario.perfilPlataforma);
  return perfis;
}

/** Usuário só da plataforma (sem organização ativa): a tela inicial dele é /plataforma. */
export function somenteDaPlataforma(sessao: SessaoAtual): boolean {
  return sessao.organizacaoAtiva === null && sessao.usuario.perfilPlataforma !== null;
}
