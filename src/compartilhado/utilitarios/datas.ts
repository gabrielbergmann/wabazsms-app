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
