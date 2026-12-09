import { configuracao } from '@/compartilhado/configuracao';
import { ErroApi } from './erro-api';

/** `application/json`, `application/problem+json` e afins (`...+json`, com ou sem charset). */
function ehJson(tipo: string): boolean {
  const essencia = tipo.split(';')[0]?.trim().toLowerCase() ?? '';
  return essencia === 'application/json' || essencia.endsWith('+json');
}

/**
 * Mutator do Orval (httpClient fetch): toda chamada à API passa por aqui.
 * - envia o cookie de sessão (credentials: 'include');
 * - mantém os cabeçalhos recebidos, inclusive `Idempotency-Key` (gerada pela tela, uma vez
 *   por intenção do usuário; nunca aqui) e um `Accept` diferente de JSON (ex.: CSV);
 * - converte resposta não OK e falha de rede em ErroApi;
 * - devolve `Blob` quando a resposta tem corpo que não é JSON (CSV do extrato, ADR-005 da
 *   spec 004); JSON, `204` e corpo vazio continuam como antes.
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
  const tipo = resposta.headers.get('Content-Type');
  if (tipo !== null && !ehJson(tipo)) {
    const arquivo = await resposta.blob();
    return (arquivo.size === 0 ? undefined : arquivo) as T;
  }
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
