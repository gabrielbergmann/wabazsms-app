import type {
  AtivacaoWaba,
  AtivacaoWabaEtapa,
  AtivacaoWabaEtapas,
  AtivacaoWabaStatus,
} from '@/compartilhado/api/gerado/modelos';
import type { EstadoEtapaTempo } from '@/compartilhado/ui/linha-do-tempo';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/*
 * Rótulos da ativação na WABA (spec 006, "Rótulos"). Moram em `pedidos` porque a fronteira do
 * ESLint proíbe `pedidos` importar `integracoes-meta` (ADR-005). No contrato, a falha é só o
 * `status` `FALHOU` (com `etapas.falhouEm`): a `etapa` guarda a última etapa alcançada.
 */

export const etapaAtivacao = {
  AGUARDANDO_NUMERO: 'Aguardando o número',
  NUMERO_ADICIONADO: 'Número adicionado na WABA',
  CODIGO_SOLICITADO: 'Código pedido à Meta',
  CODIGO_RECEBIDO: 'Código recebido',
  CODIGO_CONFIRMADO: 'Código confirmado',
  REGISTRADO: 'Número registrado',
} as const satisfies Record<AtivacaoWabaEtapa, string>;

export const statusAtivacao = {
  EM_ANDAMENTO: { rotulo: 'Em andamento', tom: 'alerta', pulsar: true },
  CONCLUIDA: { rotulo: 'Concluída', tom: 'sucesso' },
  FALHOU: { rotulo: 'Falhou', tom: 'erro' },
} as const satisfies Record<AtivacaoWabaStatus, ConfigSelo>;

/** Etapas com horário, na ordem da máquina de estados da API (spec 007 da API). */
const ETAPAS_COM_HORARIO = [
  ['NUMERO_ADICIONADO', 'numeroAdicionadoEm'],
  ['CODIGO_SOLICITADO', 'codigoSolicitadoEm'],
  ['CODIGO_RECEBIDO', 'codigoRecebidoEm'],
  ['CODIGO_CONFIRMADO', 'codigoConfirmadoEm'],
  ['REGISTRADO', 'registradoEm'],
] as const satisfies readonly (readonly [AtivacaoWabaEtapa, keyof AtivacaoWabaEtapas])[];

export interface EtapaDaLinha {
  etapa: (typeof ETAPAS_COM_HORARIO)[number][0];
  rotulo: string;
  /** Horário ISO da etapa concluída ou da falha; `null` nas futuras. */
  ocorridaEm: string | null;
  estado: EstadoEtapaTempo;
}

/**
 * Linha do tempo da ativação (RF20, RF22): concluídas com horário, a próxima destacada
 * (`atual`) enquanto estiver em andamento, ou marcada como falha com `falhouEm`; as demais
 * pendentes.
 */
export function etapasDaAtivacao(
  ativacao: Pick<AtivacaoWaba, 'status' | 'etapas'>,
): EtapaDaLinha[] {
  let proximaMarcada = false;
  return ETAPAS_COM_HORARIO.map(([etapa, campo]): EtapaDaLinha => {
    const ocorridaEm = ativacao.etapas[campo];
    const base = { etapa, rotulo: etapaAtivacao[etapa] };
    if (ocorridaEm !== null) return { ...base, ocorridaEm, estado: 'concluida' };
    if (proximaMarcada || ativacao.status === 'CONCLUIDA') {
      return { ...base, ocorridaEm: null, estado: 'pendente' };
    }
    proximaMarcada = true;
    return ativacao.status === 'FALHOU'
      ? { ...base, ocorridaEm: ativacao.etapas.falhouEm, estado: 'falha' }
      : { ...base, ocorridaEm: null, estado: 'atual' };
  });
}
