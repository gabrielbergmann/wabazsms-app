const FUSO = 'America/Sao_Paulo';

const dataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  dateStyle: 'short',
  timeStyle: 'short',
});
const data = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, dateStyle: 'short' });
const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, timeStyle: 'short' });
const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

/** "2026-12-03T15:00:00Z" -> "03/12/2026, 12:00" (sempre em São Paulo). */
export function formatarDataHora(iso: string): string {
  return dataHora.format(new Date(iso));
}

/** "2026-12-03T15:00:00Z" -> "03/12/2026". */
export function formatarData(iso: string): string {
  return data.format(new Date(iso));
}

/** "2026-12-03T15:00:00Z" -> "12:00". */
export function formatarHora(iso: string): string {
  return hora.format(new Date(iso));
}

const MINUTO = 60;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/** Tempo relativo curto para listas: "agora", "há 5 minutos", "há 2 horas", "ontem". */
export function formatarTempoRelativo(iso: string, agora: Date = new Date()): string {
  const segundos = Math.round((new Date(iso).getTime() - agora.getTime()) / 1000);
  const absoluto = Math.abs(segundos);
  if (absoluto < MINUTO) return 'agora';
  if (absoluto < HORA) return relativo.format(Math.round(segundos / MINUTO), 'minute');
  if (absoluto < DIA) return relativo.format(Math.round(segundos / HORA), 'hour');
  if (absoluto < 7 * DIA) return relativo.format(Math.round(segundos / DIA), 'day');
  return formatarData(iso);
}

const diaIso = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const UM_DIA_MS = 86_400_000;

/** Dia do calendário de São Paulo no formato dos filtros da API: `AAAA-MM-DD`. */
export function diaEmSaoPaulo(instante: Date = new Date()): string {
  return diaIso.format(instante);
}

/** `"2026-12-03"` + `-29` -> `"2026-11-04"` (conta em dias de calendário, sem fuso). */
export function somarDias(dia: string, dias: number): string {
  return new Date(Date.parse(`${dia}T00:00:00Z`) + dias * UM_DIA_MS).toISOString().slice(0, 10);
}

/** Dias de `de` até `ate`, contando os dois (`"2026-12-01"`, `"2026-12-03"` -> 3). */
export function diasNoPeriodo(de: string, ate: string): number {
  return (
    Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / UM_DIA_MS) + 1
  );
}

/** Período máximo dos filtros por data, igual ao da API (pedidos e extrato: 366 dias). */
export const DIAS_MAXIMOS_PERIODO = 366;

/**
 * Erro do período `de`–`ate` (`AAAA-MM-DD`), mostrado no campo "Até" sem chamar a API
 * (RF25 da spec 003, RF23 da spec 004). Sem uma das datas não há erro.
 */
export function erroDoPeriodo(de: string, ate: string): string | undefined {
  if (de === '' || ate === '') return undefined;
  const dias = diasNoPeriodo(de, ate);
  if (dias < 1) return 'A data inicial deve ser igual ou anterior à final.';
  if (dias > DIAS_MAXIMOS_PERIODO) return 'Escolha um período de até 366 dias.';
  return undefined;
}

const partesSaoPaulo = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Diferença, em ms, entre o relógio de São Paulo e o UTC no instante dado (ex.: −3 h). */
function deslocamentoSaoPaulo(instante: number): number {
  const partes = Object.fromEntries(
    partesSaoPaulo.formatToParts(instante).map((parte) => [parte.type, parte.value]),
  );
  const relogio = Date.UTC(
    Number(partes.year),
    Number(partes.month) - 1,
    Number(partes.day),
    Number(partes.hour),
    Number(partes.minute),
    Number(partes.second),
  );
  return relogio - instante;
}

/**
 * Início do dia `AAAA-MM-DD` em São Paulo como instante ISO UTC, para rotas que recebem
 * faixa exata (painel da plataforma): `"2026-12-03"` -> `"2026-12-03T03:00:00.000Z"`.
 */
export function inicioDoDiaEmSaoPaulo(dia: string): string {
  const meiaNoiteUtc = Date.parse(`${dia}T00:00:00Z`);
  return new Date(meiaNoiteUtc - deslocamentoSaoPaulo(meiaNoiteUtc)).toISOString();
}
