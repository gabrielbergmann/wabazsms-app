import { caminhoSeguro } from '@/compartilhado/utilitarios/caminho-seguro';

/** Acrescenta `?voltar=` (saneado) a um caminho de acesso, se houver para onde voltar. */
export function comVoltar(caminho: string, voltar: string | null): string {
  const destino = caminhoSeguro(voltar);
  if (destino === '/') return caminho;
  const separador = caminho.includes('?') ? '&' : '?';
  return `${caminho}${separador}voltar=${encodeURIComponent(destino)}`;
}
