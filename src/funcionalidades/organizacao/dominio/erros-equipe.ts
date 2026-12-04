import { ErroApi } from '@/compartilhado/api/erro-api';

/**
 * Erros em que o estado mudou por outro caminho (outro Admin, outra aba): o diálogo fecha,
 * o `detail` vai para um toast e a lista é recarregada (spec 005, "Erros tratados na tela").
 */
const CODIGOS_ESTADO_MUDOU: readonly string[] = [
  'ORGANIZACAO_MEMBRO_NAO_ENCONTRADO',
  'ORGANIZACAO_MEMBRO_JA_ATIVO',
  'ORGANIZACAO_MEMBRO_JA_DESATIVADO',
  'ORGANIZACAO_CONVITE_NAO_ENCONTRADO',
  'ORGANIZACAO_CONVITE_NAO_PENDENTE',
];

export function estadoMudou(erro: unknown): erro is ErroApi {
  return erro instanceof ErroApi && CODIGOS_ESTADO_MUDOU.includes(erro.codigo);
}

/** Convite: e-mail já é membro ou já tem convite pendente (RF18), mostrado no campo. */
const CODIGOS_ERRO_EMAIL_CONVITE: readonly string[] = [
  'ORGANIZACAO_CONVITE_JA_MEMBRO',
  'ORGANIZACAO_CONVITE_PENDENTE_EXISTENTE',
];

export function erroDoEmailConvite(erro: unknown): erro is ErroApi {
  return erro instanceof ErroApi && CODIGOS_ERRO_EMAIL_CONVITE.includes(erro.codigo);
}
