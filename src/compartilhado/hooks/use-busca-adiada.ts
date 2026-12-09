import { useEffect, useRef, useState } from 'react';

/** Espera depois da última tecla antes de levar a busca à URL (uma requisição por busca). */
export const ATRASO_BUSCA_MS = 400;

/**
 * Campo de busca ligado à URL sem uma requisição por tecla (RNF01 da spec 008): o texto
 * fica local e só vai para `aoConfirmar` depois de `atrasoMs` sem digitar. Se a URL mudar por
 * fora (ex.: "Limpar filtros"), o campo acompanha.
 */
export function useBuscaAdiada(
  valorUrl: string,
  aoConfirmar: (valor: string) => void,
  atrasoMs: number = ATRASO_BUSCA_MS,
) {
  const [texto, definirTexto] = useState(valorUrl);
  const [ultimoValorUrl, definirUltimoValorUrl] = useState(valorUrl);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // O temporizador chama a versão mais nova de `aoConfirmar`: com vários campos adiados na
  // mesma barra, a de uma tecla antiga gravaria filtros já desatualizados na URL.
  const confirmarAtual = useRef(aoConfirmar);

  useEffect(() => {
    confirmarAtual.current = aoConfirmar;
  });

  if (valorUrl !== ultimoValorUrl) {
    definirUltimoValorUrl(valorUrl);
    definirTexto(valorUrl);
  }

  useEffect(
    () => () => {
      clearTimeout(temporizador.current);
    },
    [],
  );

  function mudar(proximo: string) {
    definirTexto(proximo);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => {
      confirmarAtual.current(proximo.trim());
    }, atrasoMs);
  }

  return { texto, mudar };
}
