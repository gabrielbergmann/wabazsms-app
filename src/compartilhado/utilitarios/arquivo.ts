/**
 * Salva um arquivo recebido da API (ex.: CSV do extrato) com o nome escolhido: cria uma URL
 * temporária, clica num link de download fora da tela e revoga a URL logo depois.
 */
export function baixarArquivo(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // O download já começou com a referência ao arquivo; a URL só ocuparia memória.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
}
