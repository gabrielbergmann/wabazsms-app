import { useState } from 'react';

/**
 * Chave de idempotência de uma intenção do usuário (compra, recarga, publicação).
 * Gere com `nova()` ao abrir a confirmação, reutilize a mesma `chave` nas novas tentativas
 * e chame `descartar()` depois do sucesso ou ao fechar a confirmação.
 */
export function useChaveIdempotencia() {
  const [chave, definirChave] = useState<string | null>(null);

  function nova(): string {
    const gerada = crypto.randomUUID();
    definirChave(gerada);
    return gerada;
  }

  function descartar() {
    definirChave(null);
  }

  return { chave, nova, descartar };
}
