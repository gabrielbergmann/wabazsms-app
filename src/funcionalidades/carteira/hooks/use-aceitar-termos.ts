import {
  getObterCarteiraQueryKey,
  useAceitarTermos,
} from '@/compartilhado/api/gerado/hooks/carteira/carteira';

/** A versão aceita não é mais a atual: a tela relê a carteira e mostra a versão nova (RF07). */
export const CODIGO_TERMOS_VERSAO_DESATUALIZADA = 'CARTEIRA_TERMOS_VERSAO_DESATUALIZADA';

/**
 * Aceite dos Termos de Uso da carteira (RF06, RF07): envia a `versaoAtual` lida da API e, no
 * sucesso ou com a versão desatualizada, relê `GET /v1/carteira`. O botão segue carregando até
 * a carteira nova chegar, para o formulário de valor aparecer já com `aceitos: true`.
 */
export function useAceitarTermosDaCarteira() {
  const mutacao = useAceitarTermos({
    mutation: {
      meta: { erroTratadoNaTela: true },
      onSuccess: (_dados, _variaveis, _resultado, contexto) =>
        contexto.client.invalidateQueries({ queryKey: getObterCarteiraQueryKey() }),
      onError: (erro, _variaveis, _resultado, contexto) => {
        if (erro.codigo === CODIGO_TERMOS_VERSAO_DESATUALIZADA) {
          void contexto.client.invalidateQueries({ queryKey: getObterCarteiraQueryKey() });
        }
      },
    },
  });

  return {
    aceitar: (versao: string) => {
      mutacao.mutate({ data: { versao } });
    },
    aceitando: mutacao.isPending,
    erro: mutacao.error,
    limparErro: mutacao.reset,
  };
}
