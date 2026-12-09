import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useGerarPreviaLanding } from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { PreviaLanding } from '@/compartilhado/api/gerado/modelos';

/**
 * Prévia renderizada pela API (ADR-002): guarda `{ url, expiraEm }` em estado local (não no
 * cache). Cada vez que a etapa de publicação é exibida (`exibida` passa a `true`), reutiliza a
 * prévia ainda válida ou pede outra, sem reaproveitar a URL vencida (RF21, RF23). Fica na
 * página da edição, para a prévia sobreviver à troca de etapa.
 */
export function usePreviaLanding(idLanding: string, exibida: boolean) {
  const [previa, definirPrevia] = useState<PreviaLanding | null>(null);
  const gerar = useGerarPreviaLanding({ mutation: { meta: { erroTratadoNaTela: true } } });

  /** Pede uma prévia nova ("Atualizar prévia", RF21). */
  function pedir() {
    if (gerar.isPending) return;
    gerar.mutate({ id: idLanding }, { onSuccess: definirPrevia });
  }

  const aoExibir = useEffectEvent(() => {
    if (previa !== null && Date.now() < Date.parse(previa.expiraEm)) return;
    pedir();
  });

  // Uma vez por exibição da etapa: mudar a prévia não dispara outro pedido.
  const conferida = useRef(false);
  useEffect(() => {
    if (!exibida) {
      conferida.current = false;
      return;
    }
    if (conferida.current) return;
    conferida.current = true;
    aoExibir();
  }, [exibida]);

  return { previa, pedir, carregando: gerar.isPending, erro: gerar.error };
}
