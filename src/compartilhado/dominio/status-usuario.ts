import type { UsuarioPlataformaResumoStatus } from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/** Status da conta do usuário (enum gerado pelo Orval; spec 008 do app). */
export type StatusUsuario = UsuarioPlataformaResumoStatus;

export const statusUsuario = {
  ATIVO: { rotulo: 'Ativo', tom: 'sucesso' },
  BLOQUEADO: { rotulo: 'Bloqueado', tom: 'erro' },
} as const satisfies Record<StatusUsuario, ConfigSelo>;

/** Todos os status, na ordem em que os filtros os oferecem. */
export const STATUS_USUARIO = Object.keys(statusUsuario) as StatusUsuario[];
