import { useQueries } from '@tanstack/react-query';
import {
  getListarNumerosWabaMetaQueryOptions,
  getObterBmMetaQueryOptions,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import type { BmMeta, BmMetaDetalhe, WabaMeta } from '@/compartilhado/api/gerado/modelos';

/** Uma linha da Gestão de BMs: a WABA, a BM dona e a quantidade de números (se já lida). */
export interface LinhaWaba {
  bm: BmMetaDetalhe;
  waba: WabaMeta;
  numeros: number | undefined;
}

const opcoesConsulta = { query: { meta: { erroTratadoNaTela: true } } };

/**
 * Gestão de BMs montada no cliente (RF13, ADR-004): o detalhe de cada BM traz as WABAs e a
 * lista de números de cada WABA dá a quantidade. Uma consulta por BM e por WABA, em paralelo,
 * com as chaves geradas (o mesmo cache do detalhe da BM).
 */
export function useWabasDasBms(bms: readonly BmMeta[] | undefined) {
  const detalhes = useQueries({
    queries: (bms ?? []).map((bm) => getObterBmMetaQueryOptions(bm.id, opcoesConsulta)),
  });
  const pares = detalhes.flatMap(({ data: bm }) =>
    bm === undefined ? [] : bm.wabas.map((waba) => ({ bm, waba })),
  );
  const numeros = useQueries({
    queries: pares.map(({ waba }) => getListarNumerosWabaMetaQueryOptions(waba.id, opcoesConsulta)),
  });
  const linhas: LinhaWaba[] = pares.map((par, indice) => ({
    ...par,
    numeros: numeros[indice]?.data?.itens.length,
  }));
  return {
    linhas,
    carregando: detalhes.some((consulta) => consulta.isPending),
    erro: detalhes.find((consulta) => consulta.isError)?.error ?? null,
  };
}
