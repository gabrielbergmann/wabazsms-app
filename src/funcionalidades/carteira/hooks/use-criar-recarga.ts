import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { cabecalhoIdempotencia } from '@/compartilhado/api/cliente-http';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import { getObterCarteiraQueryKey } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import {
  getListarRecargasQueryKey,
  getObterRecargaQueryKey,
  useCriarRecarga,
} from '@/compartilhado/api/gerado/hooks/recargas/recargas';
import { useChaveIdempotencia } from '@/compartilhado/hooks/use-chave-idempotencia';

/** A organização ainda não aceitou a versão atual dos Termos (RF07). */
export const CODIGO_TERMOS_NAO_ACEITOS = 'CARTEIRA_TERMOS_NAO_ACEITOS';
/** Campo do corpo de `POST /v1/recargas` nos `erros[]` de validação (RF11). */
const CAMPO_VALOR = 'valorCentavos';

export interface ReacoesCriarRecarga {
  /** Termos recusados pela API: a tela volta ao passo dos Termos com o `detail` (RF07). */
  aoRecusarTermos: (erro: ErroApi) => void;
  /** `erros[]` de validação do valor: a mensagem vai para o campo (RF11). */
  aoRecusarValor: (mensagem: string) => void;
}

/**
 * Recarga Pix (RF09 a RF11, ADR-006): a `Idempotency-Key` nasce ao abrir a confirmação, vale
 * para todas as tentativas dessa intenção e morre ao fechar ou depois do sucesso. No `201`,
 * grava a recarga no cache, invalida a lista de recargas e abre o detalhe.
 */
export function useCriarRecargaPix() {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const { chave, nova, descartar } = useChaveIdempotencia();
  const mutacao = useCriarRecarga({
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

  function criar(valorCentavos: number, reacoes: ReacoesCriarRecarga) {
    mutacao.mutate(
      { data: { valorCentavos } },
      {
        onSuccess: (recarga) => {
          queryClient.setQueryData(getObterRecargaQueryKey(recarga.id), recarga);
          void queryClient.invalidateQueries({ queryKey: getListarRecargasQueryKey() });
          descartar();
          void navegar(`/carteira/recargas/${recarga.id}`);
        },
        onError: (erro) => {
          const mensagemValor = erro.errosPorCampo[CAMPO_VALOR];
          if (erro.codigo === CODIGO_TERMOS_NAO_ACEITOS) {
            void queryClient.invalidateQueries({ queryKey: getObterCarteiraQueryKey() });
            fechar();
            reacoes.aoRecusarTermos(erro);
          } else if (mensagemValor !== undefined) {
            fechar();
            reacoes.aoRecusarValor(mensagemValor);
          }
          // Demais recusas e falhas ficam na confirmação, para "Tentar de novo" com a mesma chave.
        },
      },
    );
  }

  return {
    abrir,
    fechar,
    criar,
    /** Chave da intenção atual (nula com a confirmação fechada). */
    chave,
    enviando: mutacao.isPending,
    erro: mutacao.error,
  };
}
