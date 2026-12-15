import type { ConexaoMeta } from '@/compartilhado/api/gerado/modelos';

/** O app só sai para a página de login da Meta, mesmo com a URL vindo da API (RF04). */
export function ehUrlDeLoginMeta(url: string): boolean {
  const lida = URL.parse(url);
  return lida?.origin === 'https://www.facebook.com' && lida.username === '';
}

/** O que a Meta devolveu na URL da tela (RF05, RF07). */
export type RetornoMeta = { tipo: 'codigo'; codigo: string; estado: string } | { tipo: 'recusado' };

export function lerRetornoMeta(busca: URLSearchParams): RetornoMeta | null {
  const codigo = busca.get('code');
  const estado = busca.get('state');
  if (codigo !== null && estado !== null) return { tipo: 'codigo', codigo, estado };
  return busca.has('error') ? { tipo: 'recusado' } : null;
}

export function mensagemConectadas(total: number): string {
  return total === 1 ? 'Conta Meta conectada.' : `${String(total)} contas Meta conectadas.`;
}

/** O que ficou de fora da conexão e como incluir (RF06, RF14b). */
export function avisosDaConexao({ conexoes, contasIgnoradas }: ConexaoMeta): string[] {
  const avisos: string[] = [];
  if (contasIgnoradas === 1) {
    avisos.push(
      '1 conta do WhatsApp que você marcou é de uma BM que não foi marcada e ficou de fora. Para incluí-la, conecte de novo marcando também essa BM.',
    );
  } else if (contasIgnoradas > 1) {
    avisos.push(
      `${String(contasIgnoradas)} contas do WhatsApp que você marcou são de BMs que não foram marcadas e ficaram de fora. Para incluí-las, conecte de novo marcando também essas BMs.`,
    );
  }
  const semLeitura = conexoes.filter((conexao) => !conexao.contasLidas);
  if (semLeitura.length > 0) {
    const nomes = semLeitura.map(({ bm }) => bm.nome ?? `BM ${bm.metaBmId}`).join(', ');
    avisos.push(
      `A Meta não deixou ler as contas do WhatsApp de: ${nomes}. Confira se você é administrador nessa BM e conecte de novo.`,
    );
  }
  const semContas = conexoes.filter(({ contasLidas, wabas }) => contasLidas && wabas.length === 0);
  if (semContas.length > 0) {
    const nomes = semContas.map(({ bm }) => bm.nome ?? `BM ${bm.metaBmId}`).join(', ');
    avisos.push(
      `Nenhuma conta do WhatsApp encontrada em: ${nomes}. Abra "Ver WABAs e números" para criar uma.`,
    );
  }
  return avisos;
}
