import { useEffect, useSyncExternalStore } from 'react';
import { useMatches } from 'react-router';
import { ehDadosRota } from '@/compartilhado/dominio/permissoes';

/**
 * Título definido pela própria página quando depende de dados (por exemplo, "Pedido Gold" no
 * detalhe do pedido). Vale enquanto a página estiver montada e tem prioridade sobre o
 * `handle.titulo` da rota.
 */
let tituloDaPagina: string | undefined;
const ouvintes = new Set<() => void>();

function definirTituloDaPagina(titulo: string | undefined): void {
  if (tituloDaPagina === titulo) return;
  tituloDaPagina = titulo;
  for (const ouvinte of ouvintes) ouvinte();
}

function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

const lerTituloDaPagina = (): string | undefined => tituloDaPagina;

/** A página informa o seu título para a trilha; `undefined` volta ao título da rota. */
export function useDefinirTituloRota(titulo: string | undefined): void {
  useEffect(() => {
    definirTituloDaPagina(titulo);
    return () => {
      definirTituloDaPagina(undefined);
    };
  }, [titulo]);
}

/** Título da página, se ela definiu um; senão, o da rota mais interna com `handle.titulo`. */
export function useTituloRota(): string | undefined {
  const matches = useMatches();
  const daPagina = useSyncExternalStore(assinar, lerTituloDaPagina, lerTituloDaPagina);
  if (daPagina !== undefined) return daPagina;
  for (const match of [...matches].reverse()) {
    if (ehDadosRota(match.handle)) return match.handle.titulo;
  }
  return undefined;
}
