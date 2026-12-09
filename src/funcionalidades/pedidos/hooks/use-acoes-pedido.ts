import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { cabecalhoIdempotencia } from '@/compartilhado/api/cliente-http';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import { getObterCarteiraQueryKey } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import {
  getListarPedidosQueryKey,
  getObterPedidoQueryKey,
  useCancelarPedido,
  useSolicitarNovoSms,
} from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import { useChaveIdempotencia } from '@/compartilhado/hooks/use-chave-idempotencia';
import { exibirToast } from '@/compartilhado/ui/toast';

export const MENSAGEM_PEDIDO_CANCELADO = 'Pedido cancelado';
export const MENSAGEM_NOVO_SMS = 'Novo SMS solicitado';

/** Recusas em que o pedido mudou do lado da API: mostra o motivo e recarrega (RF20). */
const CODIGOS_RECARREGAR = new Set([
  'PEDIDO_CANCELAMENTO_ANTES_DO_TEMPO',
  'PEDIDO_CANCELAMENTO_NAO_PERMITIDO',
  'PEDIDO_CODIGO_JA_RECEBIDO',
  'PEDIDO_NOVO_SMS_INDISPONIVEL',
]);

/**
 * Cancelar (RF18 a RF20, com `Idempotency-Key` da confirmação) e pedir novo SMS (RF21, sem
 * chave nem confirmação: é gratuito, ADR-008). O erro que encerra a confirmação fica em
 * `erroAcao`, para a tela mostrar com o código de rastreio.
 */
export function useAcoesPedido(idPedido: string) {
  const queryClient = useQueryClient();
  const { chave, nova, descartar } = useChaveIdempotencia();
  const [confirmandoCancelamento, definirConfirmando] = useState(false);
  const [erroAcao, definirErroAcao] = useState<ErroApi | null>(null);
  const cancelar = useCancelarPedido({
    mutation: { meta: { erroTratadoNaTela: true } },
    ...(chave !== null && { request: cabecalhoIdempotencia(chave) }),
  });
  const novoSms = useSolicitarNovoSms({ mutation: { meta: { erroTratadoNaTela: true } } });

  function gravar(pedido: PedidoDetalhe) {
    queryClient.setQueryData(getObterPedidoQueryKey(pedido.id), pedido);
    void queryClient.invalidateQueries({ queryKey: getListarPedidosQueryKey() });
  }

  function tratarErro(erro: ErroApi): boolean {
    if (!CODIGOS_RECARREGAR.has(erro.codigo)) return false;
    definirErroAcao(erro);
    void queryClient.invalidateQueries({ queryKey: getObterPedidoQueryKey(idPedido) });
    return true;
  }

  function abrirCancelamento() {
    cancelar.reset();
    definirErroAcao(null);
    nova();
    definirConfirmando(true);
  }

  function fecharCancelamento() {
    cancelar.reset();
    descartar();
    definirConfirmando(false);
  }

  function confirmarCancelamento() {
    cancelar.mutate(
      { id: idPedido },
      {
        onSuccess: (pedido) => {
          gravar(pedido);
          void queryClient.invalidateQueries({ queryKey: getObterCarteiraQueryKey() });
          fecharCancelamento();
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_PEDIDO_CANCELADO });
        },
        onError: (erro) => {
          // Recusa definitiva: fecha a confirmação; falha passageira: fica para "Tentar de novo".
          if (tratarErro(erro)) fecharCancelamento();
        },
      },
    );
  }

  function pedirNovoSms() {
    definirErroAcao(null);
    novoSms.mutate(
      { id: idPedido },
      {
        onSuccess: (pedido) => {
          gravar(pedido);
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_NOVO_SMS });
        },
        onError: (erro) => {
          if (!tratarErro(erro)) definirErroAcao(erro);
        },
      },
    );
  }

  return {
    confirmandoCancelamento,
    abrirCancelamento,
    fecharCancelamento,
    confirmarCancelamento,
    cancelando: cancelar.isPending,
    erroCancelamento: cancelar.error,
    pedirNovoSms,
    pedindoNovoSms: novoSms.isPending,
    erroAcao,
  };
}
