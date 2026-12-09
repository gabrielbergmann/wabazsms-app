import { useEffect, useState } from 'react';

const UM_SEGUNDO_MS = 1_000;

export interface ContagemRegressiva {
  segundosRestantes: number;
  /** `mm:ss` (minutos podem passar de 59: `125:00`). */
  texto: string;
  /** Sem data ou com o instante já alcançado. */
  terminou: boolean;
}

/** `125` -> `"02:05"`. */
export function formatarContagem(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  return `${String(minutos).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

/** Segundos inteiros que faltam até `alvoMs`, arredondando para cima (nunca negativo). */
export function segundosAte(alvoMs: number, agoraMs: number): number {
  return Math.max(0, Math.ceil((alvoMs - agoraMs) / UM_SEGUNDO_MS));
}

/**
 * Contagem regressiva até uma data ISO (janela do pedido, `cancelavelApos`, Pix, landing),
 * pelo relógio local, com um único intervalo de 1 s que para ao chegar a zero e ao desmontar
 * (ADR-005 da spec 003). `null` = sem contagem (`terminou: true`).
 */
export function useContagemRegressiva(alvo: string | null): ContagemRegressiva {
  const alvoMs = alvo === null ? null : Date.parse(alvo);
  const [agora, definirAgora] = useState(() => Date.now());

  useEffect(() => {
    if (alvoMs === null || Number.isNaN(alvoMs)) return;
    const intervalo = setInterval(() => {
      const instante = Date.now();
      definirAgora(instante);
      if (instante >= alvoMs) clearInterval(intervalo);
    }, UM_SEGUNDO_MS);
    return () => {
      clearInterval(intervalo);
    };
  }, [alvoMs]);

  if (alvoMs === null || Number.isNaN(alvoMs)) {
    return { segundosRestantes: 0, texto: formatarContagem(0), terminou: true };
  }
  const segundosRestantes = segundosAte(alvoMs, agora);
  return {
    segundosRestantes,
    texto: formatarContagem(segundosRestantes),
    terminou: segundosRestantes === 0,
  };
}
