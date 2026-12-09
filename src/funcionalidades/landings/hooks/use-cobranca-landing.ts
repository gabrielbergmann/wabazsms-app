import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { cabecalhoIdempotencia } from '@/compartilhado/api/cliente-http';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getListarLancamentosQueryKey,
  getObterCarteiraQueryKey,
} from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import {
  getListarLandingsQueryKey,
  getListarPublicacoesLandingQueryKey,
  getObterLandingQueryKey,
  usePublicarLanding,
  useRenovarLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { ResultadoPublicacaoLanding } from '@/compartilhado/api/gerado/modelos';
import { useChaveIdempotencia } from '@/compartilhado/hooks/use-chave-idempotencia';
import { exibirToast } from '@/compartilhado/ui/toast';

export type ModoCobranca = 'publicar' | 'renovar';

export const MENSAGENS_SUCESSO: Record<ModoCobranca, string> = {
  publicar: 'Landing page publicada',
  renovar: 'Landing page renovada',
};

/** Recusas que mudam o estado da landing: o detalhe é relido (RF28, RF30). */
const CODIGOS_RELER_DETALHE = new Set([
  'LANDING_INCOMPLETA',
  'LANDING_JA_PUBLICADA',
  'LANDING_RENOVACAO_NAO_PERMITIDA',
  'LANDING_RENOVACAO_FORA_DO_PRAZO',
]);

/**
 * Publicação e renovação pagas (RF26, RF27, RF29, RNF04): a `Idempotency-Key` nasce ao abrir a
 * confirmação (`abrir`), vale para todas as tentativas dessa intenção e é descartada ao fechar
 * ou depois do sucesso. No sucesso, invalida landings, saldo e extrato, avisa e abre o detalhe.
 */
export function useCobrancaLanding(idLanding: string, modo: ModoCobranca) {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const { chave, nova, descartar } = useChaveIdempotencia();
  const opcoes = {
    mutation: { meta: { erroTratadoNaTela: true } },
    ...(chave !== null && { request: cabecalhoIdempotencia(chave) }),
  };
  const publicar = usePublicarLanding(opcoes);
  const renovar = useRenovarLanding(opcoes);
  const mutacao = modo === 'publicar' ? publicar : renovar;

  function abrir() {
    mutacao.reset();
    nova();
  }

  function fechar() {
    mutacao.reset();
    descartar();
  }

  function aoSucesso(resultado: ResultadoPublicacaoLanding) {
    queryClient.setQueryData(getObterLandingQueryKey(idLanding), resultado.landing);
    void queryClient.invalidateQueries({ queryKey: getListarLandingsQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getObterLandingQueryKey(idLanding) });
    void queryClient.invalidateQueries({
      queryKey: getListarPublicacoesLandingQueryKey(idLanding),
    });
    void queryClient.invalidateQueries({ queryKey: getObterCarteiraQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getListarLancamentosQueryKey() });
    descartar();
    exibirToast({ tom: 'sucesso', titulo: MENSAGENS_SUCESSO[modo] });
    void navegar(`/landings/${idLanding}`);
  }

  function cobrar(prazoHoras: number, aoRecusar?: (erro: ErroApi) => void) {
    const callbacks = {
      onSuccess: aoSucesso,
      onError: (erro: ErroApi) => {
        if (CODIGOS_RELER_DETALHE.has(erro.codigo)) {
          void queryClient.invalidateQueries({ queryKey: getObterLandingQueryKey(idLanding) });
        }
        aoRecusar?.(erro);
      },
    };
    if (modo === 'publicar') {
      publicar.mutate({ id: idLanding, data: { prazoHoras, cienteSemGarantia: true } }, callbacks);
    } else {
      renovar.mutate({ id: idLanding, data: { prazoHoras } }, callbacks);
    }
  }

  return { abrir, fechar, cobrar, chave, enviando: mutacao.isPending, erro: mutacao.error };
}
