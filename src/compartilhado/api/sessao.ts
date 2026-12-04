import {
  getObterSessaoAtualQueryKey,
  getObterSessaoAtualQueryOptions,
} from './gerado/hooks/sessoes/sessoes';

/** Chave da sessão no cache (gerada pelo Orval). */
export const chaveSessao = getObterSessaoAtualQueryKey;

/**
 * `GET /v1/sessao` com a marca `sessaoPeloRoteador`: o 401 dela não aciona o tratamento
 * global (as guardas e as telas de acesso decidem o que fazer sem sessão).
 */
export function opcoesConsultaSessao() {
  return getObterSessaoAtualQueryOptions({ query: { meta: { sessaoPeloRoteador: true } } });
}
