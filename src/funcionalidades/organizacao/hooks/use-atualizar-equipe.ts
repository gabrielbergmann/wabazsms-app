import { useQueryClient } from '@tanstack/react-query';
import { getListarConvitesQueryKey } from '@/compartilhado/api/gerado/hooks/convites/convites';
import { getListarMembrosQueryKey } from '@/compartilhado/api/gerado/hooks/membros/membros';
import { chaveSessao } from '@/compartilhado/api/sessao';

/**
 * Invalidações depois de mutar a equipe (skill consumo-api): a chave gerada sem parâmetros é
 * o prefixo de todas as páginas e filtros. Mexer no próprio membro (`voce`) muda a sessão
 * (perfil e permissões, RF11).
 */
export function useAtualizarEquipe() {
  const queryClient = useQueryClient();
  return {
    membros: async (incluiVoce = false) => {
      await queryClient.invalidateQueries({ queryKey: getListarMembrosQueryKey() });
      if (incluiVoce) await queryClient.invalidateQueries({ queryKey: chaveSessao() });
    },
    convites: () => queryClient.invalidateQueries({ queryKey: getListarConvitesQueryKey() }),
  };
}
