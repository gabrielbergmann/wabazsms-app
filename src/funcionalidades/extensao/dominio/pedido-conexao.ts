import type { AutorizarExtensao } from '@/compartilhado/api/gerado/modelos';
import { AutorizarExtensaoBody } from '@/compartilhado/api/gerado/zod/extensao/extensao.zod';

/**
 * Lê `?extensao=&desafio=&estado=` com o formato do contrato da API (RF07). Faltando um ou fora
 * do formato, devolve `null`. Parâmetro repetido também é recusado: não há como saber qual vale.
 */
export function lerPedidoConexao(busca: URLSearchParams): AutorizarExtensao | null {
  const nomes = ['extensao', 'desafio', 'estado'] as const;
  if (nomes.some((nome) => busca.getAll(nome).length !== 1)) return null;
  const lido = AutorizarExtensaoBody.safeParse({
    extensaoId: busca.get('extensao'),
    desafio: busca.get('desafio'),
    estado: busca.get('estado'),
  });
  return lido.success ? lido.data : null;
}

/**
 * Só deixa o app navegar para o endereço da própria extensão que pediu a conexão (RF05 e
 * ADR-002): `https`, host exato, sem usuário, senha ou porta. Barreira contra redirecionamento
 * aberto mesmo que a API seja mal configurada, porque o endereço leva o código.
 */
export function enderecoRetornoSeguro(endereco: string, extensaoId: string): string | null {
  let url: URL;
  try {
    url = new URL(endereco);
  } catch {
    // Texto que não é URL absoluta: não navega.
    return null;
  }
  const confere =
    /^[a-p]{32}$/.test(extensaoId) &&
    url.origin === `https://${extensaoId}.chromiumapp.org` &&
    url.username === '' &&
    url.password === '';
  return confere ? url.href : null;
}
