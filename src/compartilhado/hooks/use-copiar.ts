import { useEffect, useState } from 'react';

const TEMPO_COPIADO_MS = 2_000;

/** Copia texto para a área de transferência e marca "copiado" por 2 s. */
export function useCopiar() {
  const [copiado, definirCopiado] = useState(false);

  useEffect(() => {
    if (!copiado) return;
    const temporizador = setTimeout(() => {
      definirCopiado(false);
    }, TEMPO_COPIADO_MS);
    return () => {
      clearTimeout(temporizador);
    };
  }, [copiado]);

  async function copiar(texto: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(texto);
      definirCopiado(true);
      return true;
    } catch {
      // Sem permissão de área de transferência: quem chamou decide como avisar.
      return false;
    }
  }

  return { copiado, copiar };
}
