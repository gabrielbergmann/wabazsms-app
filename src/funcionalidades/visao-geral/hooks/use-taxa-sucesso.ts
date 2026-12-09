import { useListarPedidos } from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import type { ListarPedidosParams } from '@/compartilhado/api/gerado/modelos';
import {
  juntarStatus,
  STATUS_COM_CODIGO,
  STATUS_FINALIZADOS,
} from '@/compartilhado/dominio/status-pedido';
import { diaEmSaoPaulo, somarDias } from '@/compartilhado/utilitarios/datas';

/** Janela da taxa: hoje e os 29 dias anteriores, no calendário de São Paulo (RF02). */
export const DIAS_TAXA_SUCESSO = 30;

/** Parâmetros das duas contagens; `tamanho=1` porque só o `total` interessa (RNF03). */
export function parametrosTaxaSucesso(agora: Date = new Date()) {
  const ate = diaEmSaoPaulo(agora);
  const de = somarDias(ate, -(DIAS_TAXA_SUCESSO - 1));
  const base = { de, ate, tamanho: 1 } satisfies ListarPedidosParams;
  return {
    comCodigo: { ...base, status: juntarStatus(STATUS_COM_CODIGO) },
    finalizados: { ...base, status: juntarStatus(STATUS_FINALIZADOS) },
  };
}

/** Porcentagem inteira; `null` sem pedidos finalizados no período. */
export function calcularTaxa(comCodigo: number, finalizados: number): number | null {
  return finalizados === 0 ? null : Math.round((comCodigo / finalizados) * 100);
}

/**
 * Taxa de sucesso dos últimos 30 dias (ADR-001): pedidos com código ÷ pedidos finalizados,
 * por duas contagens da lista. Quando a API tiver um resumo da organização, só este hook muda.
 */
export function useTaxaSucesso(habilitado = true) {
  const parametros = parametrosTaxaSucesso();
  const opcoes = { query: { enabled: habilitado, meta: { erroTratadoNaTela: true } } };
  const comCodigo = useListarPedidos(parametros.comCodigo, opcoes);
  const finalizados = useListarPedidos(parametros.finalizados, opcoes);
  const totais =
    comCodigo.data !== undefined && finalizados.data !== undefined
      ? { comCodigo: comCodigo.data.total, finalizados: finalizados.data.total }
      : undefined;
  return {
    carregando: comCodigo.isPending || finalizados.isPending,
    erro: comCodigo.isError || finalizados.isError,
    taxa: totais === undefined ? undefined : calcularTaxa(totais.comCodigo, totais.finalizados),
  };
}
