import { useQueryClient } from '@tanstack/react-query';
import {
  getListarLandingsQueryKey,
  useExcluirLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { Landing } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { exibirToast } from '@/compartilhado/ui/toast';

export const MENSAGEM_LANDING_EXCLUIDA = 'Landing page excluída';

export interface PropsConfirmacaoExcluirLanding {
  /** Landing a excluir; `null` com a confirmação fechada. */
  landing: Pick<Landing, 'id' | 'nome'> | null;
  aoFechar: () => void;
  /** Depois da exclusão (o detalhe volta para a lista). */
  aoExcluir?: () => void;
}

/**
 * Exclusão de rascunho ou vencida (RF33, ADR-007): `DELETE /v1/landings/{id}`, lista
 * invalidada; a recusa (`LANDING_NAO_PODE_EXCLUIR`) mostra o `detail` na própria confirmação.
 */
export function ConfirmacaoExcluirLanding({
  landing,
  aoFechar,
  aoExcluir,
}: PropsConfirmacaoExcluirLanding) {
  const queryClient = useQueryClient();
  const excluir = useExcluirLanding({ mutation: { meta: { erroTratadoNaTela: true } } });

  function fechar() {
    excluir.reset();
    aoFechar();
  }

  return (
    <ConfirmacaoAcao
      aberto={landing !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) fechar();
      }}
      titulo="Excluir landing page?"
      descricao={
        landing === null
          ? undefined
          : `"${landing.nome}" sai da lista e o endereço fica livre. Não dá para desfazer.`
      }
      rotuloConfirmar="Excluir"
      variante="perigo"
      carregando={excluir.isPending}
      aoConfirmar={() => {
        if (landing === null) return;
        excluir.mutate(
          { id: landing.id },
          {
            onSuccess: () => {
              void queryClient.invalidateQueries({ queryKey: getListarLandingsQueryKey() });
              exibirToast({ tom: 'sucesso', titulo: MENSAGEM_LANDING_EXCLUIDA });
              fechar();
              aoExcluir?.();
            },
          },
        );
      }}
    >
      {excluir.error !== null && <AvisoErroApi erro={excluir.error} />}
    </ConfirmacaoAcao>
  );
}
