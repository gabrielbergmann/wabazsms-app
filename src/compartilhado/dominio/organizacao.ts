import type {
  ConviteSituacao,
  MembroStatus,
  OrganizacaoStatus,
  SessaoAtual,
} from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/** Rótulos e tons dos status da organização, do membro e do convite (spec 005 do app). */
export const statusOrganizacao = {
  ATIVA: { rotulo: 'Ativa', tom: 'sucesso' },
  BLOQUEADA: { rotulo: 'Bloqueada', tom: 'erro' },
} as const satisfies Record<OrganizacaoStatus, ConfigSelo>;

export const statusMembro = {
  ATIVO: { rotulo: 'Ativo', tom: 'sucesso' },
  DESATIVADO: { rotulo: 'Desativado', tom: 'neutro' },
} as const satisfies Record<MembroStatus, ConfigSelo>;

export const situacaoConvite = {
  PENDENTE: { rotulo: 'Convite pendente', tom: 'alerta' },
  EXPIRADO: { rotulo: 'Expirado', tom: 'neutro' },
  ACEITO: { rotulo: 'Aceito', tom: 'sucesso' },
  CANCELADO: { rotulo: 'Cancelado', tom: 'neutro' },
} as const satisfies Record<ConviteSituacao, ConfigSelo>;

/**
 * O Admin precisa ativar a 2FA para usar equipe, Meta e integrações
 * (`organizacaoAtiva.exigeSegundoFator`, spec 003 da API).
 */
export function organizacaoExigeSegundoFator(sessao: SessaoAtual | undefined | null): boolean {
  return sessao?.organizacaoAtiva?.exigeSegundoFator === true;
}

/**
 * A organização ativa está bloqueada: `organizacaoAtiva` não traz o status, então ele vem do
 * item de `organizacoes` com o mesmo id (ADR-002 da spec 005).
 */
export function organizacaoAtivaBloqueada(sessao: SessaoAtual | undefined | null): boolean {
  const ativa = sessao?.organizacaoAtiva;
  if (ativa === null || ativa === undefined) return false;
  return (
    sessao?.organizacoes.some((item) => item.id === ativa.id && item.status === 'BLOQUEADA') ===
    true
  );
}
