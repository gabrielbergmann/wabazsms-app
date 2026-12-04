import { useCallback, useRef, useState } from 'react';
import type { ControleTurnstile } from '../componentes/turnstile';

/** Token atual do desafio e o pedido de um novo depois de cada resposta da API (RF07). */
export function useTurnstile() {
  const [token, definirToken] = useState<string | null>(null);
  const controle = useRef<ControleTurnstile>(null);
  const reiniciar = useCallback(() => {
    definirToken(null);
    controle.current?.reiniciar();
  }, []);
  return { token, aoMudarToken: definirToken, controle, reiniciar };
}

export const ROTULO_AGUARDANDO_TURNSTILE = 'Conclua a verificação de segurança';
