import { useQueryClient } from '@tanstack/react-query';
import {
  getListarChavesApiQueryKey,
  getListarEntregasWebhookQueryKey,
  getListarWebhooksQueryKey,
  getObterEntregaWebhookQueryKey,
  getObterWebhookQueryKey,
} from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';

/**
 * Invalidações depois de mutar chaves e webhooks (skill consumo-api). A chave gerada das
 * entregas sem parâmetros é o prefixo de todas as páginas e filtros.
 */
export function useAtualizarIntegracoes() {
  const queryClient = useQueryClient();
  return {
    chaves: () => queryClient.invalidateQueries({ queryKey: getListarChavesApiQueryKey() }),
    webhooks: () => queryClient.invalidateQueries({ queryKey: getListarWebhooksQueryKey() }),
    webhook: (id: string) =>
      queryClient.invalidateQueries({ queryKey: getObterWebhookQueryKey(id) }),
    entregas: (id: string) =>
      queryClient.invalidateQueries({ queryKey: getListarEntregasWebhookQueryKey(id) }),
    entrega: (id: string, entregaId: string) =>
      queryClient.invalidateQueries({ queryKey: getObterEntregaWebhookQueryKey(id, entregaId) }),
  };
}
