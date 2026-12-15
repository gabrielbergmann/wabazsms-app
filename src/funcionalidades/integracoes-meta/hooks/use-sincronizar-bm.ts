import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  getListarBmsMetaQueryKey,
  useSincronizarBmMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { invalidarRecurso } from '@/compartilhado/api/sse';
import { exibirToast } from '@/compartilhado/ui/toast';

export const MENSAGEM_SINCRONIZACAO =
  'Sincronização solicitada. Os dados são atualizados em instantes.';
/** Espera local depois de pedir a sincronização (RF11, ADR-007). */
export const ESPERA_SINCRONIZACAO_MS = 60_000;

export interface SincronizacaoBm {
  /** `aoPedir` roda quando a API aceita o pedido. */
  sincronizar: (aoPedir?: () => void) => void;
  carregando: boolean;
  aguardando: boolean;
}

/** "Sincronizar" de uma BM (RF11); fica em quem não desmonta durante a espera. */
export function useSincronizarBm(idBm: string): SincronizacaoBm {
  const queryClient = useQueryClient();
  const [aguardando, definirAguardando] = useState(false);
  const pedido = useSincronizarBmMeta();

  // Depois do 202, a ação volta em 60 s e a BM é lida de novo (ADR-007: sem consulta periódica).
  useEffect(() => {
    if (!aguardando) return;
    const prazo = setTimeout(() => {
      definirAguardando(false);
      void invalidarRecurso(queryClient, getListarBmsMetaQueryKey()[0]);
    }, ESPERA_SINCRONIZACAO_MS);
    return () => {
      clearTimeout(prazo);
    };
  }, [aguardando, queryClient]);

  function sincronizar(aoPedir?: () => void) {
    pedido.mutate(
      { id: idBm },
      {
        onSuccess: () => {
          definirAguardando(true);
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_SINCRONIZACAO });
          aoPedir?.();
        },
      },
    );
  }

  return { sincronizar, carregando: pedido.isPending, aguardando };
}
