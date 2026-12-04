import { useQuery } from '@tanstack/react-query';
import { opcoesConsultaSessao } from '@/compartilhado/api/sessao';

/** Sessão atual, lida do cache que a guarda de rota já preencheu. */
export function useSessao() {
  return useQuery(opcoesConsultaSessao()).data;
}
