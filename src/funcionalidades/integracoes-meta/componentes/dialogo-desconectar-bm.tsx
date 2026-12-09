import { useDesconectarBmMeta } from '@/compartilhado/api/gerado/hooks/meta/meta';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { nomeDaBm } from './cartao-bm';

export interface PropsDialogoDesconectarBm {
  /** BM a desconectar; `null` fecha o diálogo. */
  bm: BmMeta | null;
  aoFechar: () => void;
  /** Desconectou: recebe o `aviso` da API para o `Modal` informativo (RF12). */
  aoDesconectar: (aviso: string) => void;
}

/**
 * "Desconectar conta Meta?" (RF12): `DELETE /v1/meta/bms/{id}`; o 409
 * `META_BM_COM_ATIVACAO_EM_ANDAMENTO` (e qualquer outro erro) aparece no próprio diálogo.
 */
export function DialogoDesconectarBm({ bm, aoFechar, aoDesconectar }: PropsDialogoDesconectarBm) {
  const desconexao = useDesconectarBmMeta({ mutation: { meta: { erroTratadoNaTela: true } } });

  function fechar() {
    desconexao.reset();
    aoFechar();
  }

  return (
    <ConfirmacaoAcao
      aberto={bm !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) fechar();
      }}
      titulo="Desconectar conta Meta?"
      descricao={
        bm === null
          ? undefined
          : `${nomeDaBm(bm)}, as WABAs e os números sincronizados saem da plataforma. Ativações novas nesta conta deixam de ser possíveis.`
      }
      rotuloConfirmar="Desconectar"
      variante="perigo"
      carregando={desconexao.isPending}
      aoConfirmar={() => {
        if (bm === null) return;
        desconexao.mutate(
          { id: bm.id },
          {
            onSuccess: (resposta) => {
              desconexao.reset();
              aoDesconectar(resposta.aviso);
            },
          },
        );
      }}
    >
      {desconexao.error !== null ? <AvisoErroApi erro={desconexao.error} /> : undefined}
    </ConfirmacaoAcao>
  );
}
