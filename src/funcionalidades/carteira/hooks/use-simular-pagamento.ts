import { useQueryClient } from '@tanstack/react-query';
import {
  getObterRecargaQueryKey,
  useSimularPagamentoRecarga,
} from '@/compartilhado/api/gerado/hooks/recargas/recargas';

/** Recusas em que a recarga mudou ou não é simulável: mostra o motivo e relê (RF18). */
const CODIGOS_RELER = new Set([
  'PAGAMENTO_SIMULACAO_INDISPONIVEL',
  'PAGAMENTO_RECARGA_NAO_PENDENTE',
]);

/**
 * "Simular pagamento recebido" (RF14, ADR-003): só existe com `simulavel: true`. O `202` não
 * traz a recarga; a confirmação chega pelo SSE `carteira.atualizada` (RF15). O contrato exige
 * um corpo JSON, então vai `{}` (sem `valorPagoCentavos`: paga o valor da recarga).
 */
export function useSimularPagamento(idRecarga: string) {
  const queryClient = useQueryClient();
  const mutacao = useSimularPagamentoRecarga({ mutation: { meta: { erroTratadoNaTela: true } } });

  function simular() {
    mutacao.mutate(
      { id: idRecarga, data: {} },
      {
        onError: (erro) => {
          if (CODIGOS_RELER.has(erro.codigo)) {
            void queryClient.invalidateQueries({ queryKey: getObterRecargaQueryKey(idRecarga) });
          }
        },
      },
    );
  }

  return {
    simular,
    simulando: mutacao.isPending,
    /** A API aceitou a simulação; falta a confirmação chegar. */
    simulado: mutacao.isSuccess,
    erro: mutacao.error,
  };
}
