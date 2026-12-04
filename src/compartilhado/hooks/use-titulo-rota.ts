import { useMatches } from 'react-router';
import { ehDadosRota } from '@/compartilhado/dominio/permissoes';

/** Título da rota mais interna que declara `handle.titulo`. */
export function useTituloRota(): string | undefined {
  const matches = useMatches();
  for (const match of [...matches].reverse()) {
    if (ehDadosRota(match.handle)) return match.handle.titulo;
  }
  return undefined;
}
