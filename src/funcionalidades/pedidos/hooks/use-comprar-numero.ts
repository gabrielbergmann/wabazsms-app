import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { cabecalhoIdempotencia } from '@/compartilhado/api/cliente-http';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import { getObterCarteiraQueryKey } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import { getListarWabasMetaQueryKey } from '@/compartilhado/api/gerado/hooks/meta/meta';
import {
  getConsultarPrecosQueryKey,
  getListarPedidosQueryKey,
  getObterPedidoQueryKey,
  useCriarPedido,
} from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import type { CriarPedidoEntrada } from '@/compartilhado/api/gerado/modelos';
import { useChaveIdempotencia } from '@/compartilhado/hooks/use-chave-idempotencia';
import { CODIGOS_ERRO_ATIVACAO_WABA } from '../componentes/ativacao-waba/erros-ativacao';

/** Recusas que mudam a oferta: a tela recarrega os preços e continua aberta (RF10). */
const CODIGOS_RECARREGAR_PRECOS = new Set([
  'PEDIDO_NIVEL_INDISPONIVEL',
  'PEDIDO_SEM_NUMERO_DISPONIVEL',
]);

/**
 * Compra de número (RF08, RF09): a `Idempotency-Key` nasce ao abrir a confirmação, vale para
 * todas as tentativas dessa intenção e morre ao fechar ou depois do sucesso. No `201`, grava
 * o pedido no cache, invalida as listas e o saldo e abre o detalhe. Nível indisponível ou sem
 * número recarregam os preços. Recusa da ativação na WABA (RF19 da spec 006) recarrega as WABAs
 * e é entregue a `aoRecusarAtivacao`, para a tela mostrá-la no cartão da WABA.
 */
export function useComprarNumero() {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const { chave, nova, descartar } = useChaveIdempotencia();
  const mutacao = useCriarPedido({
    mutation: { meta: { erroTratadoNaTela: true } },
    ...(chave !== null && { request: cabecalhoIdempotencia(chave) }),
  });

  function abrir() {
    mutacao.reset();
    nova();
  }

  function fechar() {
    mutacao.reset();
    descartar();
  }

  function comprar(corpo: CriarPedidoEntrada, aoRecusarAtivacao?: (erro: ErroApi) => void) {
    mutacao.mutate(
      { data: corpo },
      {
        onSuccess: (pedido) => {
          queryClient.setQueryData(getObterPedidoQueryKey(pedido.id), pedido);
          void queryClient.invalidateQueries({ queryKey: getListarPedidosQueryKey() });
          void queryClient.invalidateQueries({ queryKey: getObterCarteiraQueryKey() });
          descartar();
          void navegar(`/pedidos/${pedido.id}`);
        },
        onError: (erro) => {
          if (CODIGOS_RECARREGAR_PRECOS.has(erro.codigo)) {
            void queryClient.invalidateQueries({ queryKey: getConsultarPrecosQueryKey() });
          }
          if (CODIGOS_ERRO_ATIVACAO_WABA.has(erro.codigo)) {
            void queryClient.invalidateQueries({ queryKey: getListarWabasMetaQueryKey() });
            aoRecusarAtivacao?.(erro);
          }
        },
      },
    );
  }

  return {
    abrir,
    fechar,
    comprar,
    /** Chave da intenção atual (nula com a confirmação fechada). */
    chave,
    enviando: mutacao.isPending,
    erro: mutacao.error,
  };
}
