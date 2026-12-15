import { useQueryClient } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getListarBmsMetaQueryKey,
  useSincronizarBmMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { invalidarRecurso } from '@/compartilhado/api/sse';
import { Botao } from '@/compartilhado/ui/botao';
import { exibirToast } from '@/compartilhado/ui/toast';

export const MENSAGEM_SINCRONIZACAO =
  'Sincronização solicitada. Os dados são atualizados em instantes.';
/** Espera local depois de pedir a sincronização (RF11, ADR-007). */
export const ESPERA_SINCRONIZACAO_MS = 60_000;

export interface PropsBotaoSincronizarBm {
  idBm: string;
  nome: string;
  tamanho?: 'sm';
}

/** "Sincronizar" de uma BM (RF11), no cartão e no detalhe sem WABAs. */
export function BotaoSincronizarBm({ idBm, nome, tamanho }: PropsBotaoSincronizarBm) {
  const queryClient = useQueryClient();
  const [aguardando, definirAguardando] = useState(false);
  const sincronizacao = useSincronizarBmMeta();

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

  function sincronizar() {
    sincronizacao.mutate(
      { id: idBm },
      {
        onSuccess: () => {
          definirAguardando(true);
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_SINCRONIZACAO });
        },
      },
    );
  }

  return (
    <Botao
      {...(tamanho === undefined ? {} : { tamanho })}
      icone={<RefreshCw aria-hidden="true" size={14} />}
      carregando={sincronizacao.isPending}
      disabled={aguardando}
      aria-label={`Sincronizar ${nome}`}
      onClick={sincronizar}
    >
      Sincronizar
    </Botao>
  );
}
