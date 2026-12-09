import { useRef } from 'react';
import { useBlocker } from 'react-router';

/**
 * Segura a navegação (outra etapa, outra página) enquanto a etapa atual tem alteração não
 * salva (RF15): a etapa informa o estado com `informarSujo` e a tela mostra a `BarraSalvar`
 * enquanto `bloqueio.state` for `blocked`. Um ref (e não estado) porque a etapa precisa
 * liberar a navegação no mesmo instante em que salva e avança.
 */
export function useBloqueioEdicao() {
  const sujo = useRef(false);
  const bloqueio = useBlocker(
    ({ currentLocation, nextLocation }) =>
      sujo.current &&
      (currentLocation.pathname !== nextLocation.pathname ||
        currentLocation.search !== nextLocation.search),
  );

  function informarSujo(valor: boolean) {
    sujo.current = valor;
  }

  return { bloqueio, informarSujo };
}
