import type { BmMetaStatus, WabaMetaSituacaoConta } from '@/compartilhado/api/gerado/modelos';
import type { ConfigSelo } from '@/compartilhado/ui/selo-status';

/*
 * Rótulos da Meta (spec 006, "Rótulos"). Status da BM e situação da conta são enums do
 * contrato; saúde, qualidade, status do número, status do nome e limite chegam da Meta como
 * texto livre: o que estiver fora do mapa vira "Desconhecido" em tom neutro, nunca sucesso, e
 * o valor bruto vai na dica (regra da spec 007 da API).
 */

/** Selo de um valor de texto da Meta; `valorBruto` só existe quando o valor não é conhecido. */
export interface ConfigSeloMeta extends ConfigSelo {
  valorBruto?: string;
}

export const statusBm = {
  CONECTADA: { rotulo: 'Conectada', tom: 'sucesso' },
  EXIGE_REAUTORIZACAO: { rotulo: 'Exige reautorização', tom: 'alerta' },
} as const satisfies Record<BmMetaStatus, ConfigSelo>;

export const situacaoConta = {
  NORMAL: { rotulo: 'Normal', tom: 'sucesso' },
  RESTRITA: { rotulo: 'Restrita', tom: 'alerta' },
  BANIMENTO_AGENDADO: { rotulo: 'Banimento agendado', tom: 'erro' },
  BANIDA: { rotulo: 'Banida', tom: 'erro' },
} as const satisfies Record<WabaMetaSituacaoConta, ConfigSelo>;

/** `health_status.can_send_message` da Meta: fala de enviar mensagens, não de banimento. */
const SAUDE: Readonly<Record<string, ConfigSelo>> = {
  AVAILABLE: { rotulo: 'Disponível', tom: 'sucesso' },
  LIMITED: { rotulo: 'Limitada', tom: 'alerta' },
  BLOCKED: { rotulo: 'Sem envio de mensagens', tom: 'erro' },
};

/** `quality_rating` do número (`UNKNOWN` e `NA` caem em "Desconhecida"). */
const QUALIDADE: Readonly<Record<string, ConfigSelo>> = {
  GREEN: { rotulo: 'Alta', tom: 'sucesso' },
  YELLOW: { rotulo: 'Média', tom: 'alerta' },
  RED: { rotulo: 'Baixa', tom: 'erro' },
};

/** `status` do número: a Meta só confirma estes valores (guia `meta-whatsapp.md`). */
const STATUS_NUMERO: Readonly<Record<string, ConfigSelo>> = {
  CONNECTED: { rotulo: 'Conectado', tom: 'sucesso' },
  PENDING: { rotulo: 'Pendente', tom: 'alerta' },
  DISCONNECTED: { rotulo: 'Desconectado', tom: 'erro' },
  FLAGGED: { rotulo: 'Sinalizado', tom: 'alerta' },
  RESTRICTED: { rotulo: 'Restrito', tom: 'alerta' },
  RATE_LIMITED: { rotulo: 'Com limite de envio', tom: 'alerta' },
};

/** `name_status` do número. */
const STATUS_NOME: Readonly<Record<string, ConfigSelo>> = {
  APPROVED: { rotulo: 'Aprovado', tom: 'sucesso' },
  AVAILABLE_WITHOUT_REVIEW: { rotulo: 'Liberado sem revisão', tom: 'info' },
  PENDING_REVIEW: { rotulo: 'Em análise', tom: 'alerta' },
  DECLINED: { rotulo: 'Recusado', tom: 'erro' },
  EXPIRED: { rotulo: 'Expirado', tom: 'neutro' },
  NONE: { rotulo: 'Sem pedido', tom: 'neutro' },
};

/** Limite de conversas por dia da BM, da WABA ou do número. */
const LIMITE: Readonly<Record<string, string>> = {
  TIER_50: '50 conversas por dia',
  TIER_250: '250 conversas por dia',
  TIER_1K: '1 mil conversas por dia',
  TIER_2K: '2 mil conversas por dia',
  TIER_10K: '10 mil conversas por dia',
  TIER_100K: '100 mil conversas por dia',
  TIER_UNLIMITED: 'Ilimitado',
};

function seloDeTexto(
  mapa: Readonly<Record<string, ConfigSelo>>,
  valor: string | null,
  desconhecido: string,
): ConfigSeloMeta {
  if (valor === null || valor === '') return { rotulo: desconhecido, tom: 'neutro' };
  const conhecido = mapa[valor];
  return conhecido ?? { rotulo: desconhecido, tom: 'neutro', valorBruto: valor };
}

export function seloSaude(valor: string | null): ConfigSeloMeta {
  return seloDeTexto(SAUDE, valor, 'Desconhecida');
}

export function seloQualidade(valor: string | null): ConfigSeloMeta {
  return seloDeTexto(QUALIDADE, valor, 'Desconhecida');
}

export function seloStatusNumero(valor: string | null): ConfigSeloMeta {
  return seloDeTexto(STATUS_NUMERO, valor, 'Desconhecido');
}

export function seloStatusNome(valor: string | null): ConfigSeloMeta {
  return seloDeTexto(STATUS_NOME, valor, 'Desconhecido');
}

/** `TIER_1K` -> "1 mil conversas por dia"; outro valor, como veio; sem valor, "—". */
export function rotuloLimite(valor: string | null): string {
  if (valor === null || valor === '') return '—';
  return LIMITE[valor] ?? valor;
}
