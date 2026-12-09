/**
 * Recusas da criação do pedido que dizem respeito à ativação na WABA (RF19): o `detail` vai
 * para o cartão "Ativar numa WABA" e a lista de WABAs é lida de novo.
 */
export const CODIGOS_ERRO_ATIVACAO_WABA: ReadonlySet<string> = new Set([
  'PEDIDO_ATIVACAO_WABA_INDISPONIVEL',
  'META_WABA_INDISPONIVEL',
  'META_BM_EXIGE_REAUTORIZACAO',
  'META_BM_LIMITE_NUMEROS',
  'META_WABA_NAO_ENCONTRADA',
  'META_NOME_EXIBICAO_INVALIDO',
]);

/** Este vai no campo "Nome de exibição", não no aviso do cartão. */
export const CODIGO_NOME_EXIBICAO_INVALIDO = 'META_NOME_EXIBICAO_INVALIDO';
