import { configuracao } from '@/compartilhado/configuracao';
import { ErroApi } from './erro-api';

/**
 * Mutator do Orval (httpClient fetch): toda chamada à API passa por aqui.
 * - envia o cookie de sessão (credentials: 'include');
 * - mantém os cabeçalhos recebidos, inclusive `Idempotency-Key` (gerada pela tela, uma vez
 *   por intenção do usuário; nunca aqui);
 * - converte resposta não OK e falha de rede em ErroApi.
 */
export async function clienteHttp<T>(url: string, opcoes: RequestInit = {}): Promise<T> {
  const cabecalhos = new Headers(opcoes.headers);
  if (!cabecalhos.has('Accept')) cabecalhos.set('Accept', 'application/json');
  if (typeof opcoes.body === 'string' && !cabecalhos.has('Content-Type')) {
    cabecalhos.set('Content-Type', 'application/json');
  }

  let resposta: Response;
  try {
    resposta = await fetch(`${configuracao.urlApi}${url}`, {
      ...opcoes,
      headers: cabecalhos,
      credentials: 'include',
    });
  } catch (causa) {
    // Cancelamento (troca de página, consulta descartada) não é falha de conexão: repassa o motivo.
    if (opcoes.signal?.aborted) throw opcoes.signal.reason;
    throw ErroApi.semConexao(causa);
  }

  if (!resposta.ok) throw await ErroApi.deResposta(resposta);
  if (resposta.status === 204) return undefined as T;
  const texto = await resposta.text();
  return (texto === '' ? undefined : JSON.parse(texto)) as T;
}

/** Tipos usados pelo código gerado do Orval. */
export type ErrorType<_Erro> = ErroApi;
export type BodyType<Corpo> = Corpo;

/** Cabeçalho de idempotência para mutações que movimentam dinheiro (RF-API-06). */
export function cabecalhoIdempotencia(chave: string): { headers: Record<string, string> } {
  return { headers: { 'Idempotency-Key': chave } };
}
