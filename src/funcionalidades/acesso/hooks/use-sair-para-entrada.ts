import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { useSair } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';

/** Sai e vai para `destino` (padrão `/entrar`), limpando o cache depois de sair da tela. */
export function useSairParaEntrada() {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const sair = useSair();
  return {
    pendente: sair.isPending,
    sair: (destino = '/entrar') => {
      sair.mutate(undefined, {
        onSuccess: () => {
          void (async () => {
            await navegar(destino);
            queryClient.clear();
          })();
        },
      });
    },
  };
}
