import { useEffect, useRef, type ReactNode } from 'react';
import { NOME_PRODUTO } from './cabecalho-pagina';

export interface PropsCabecalhoAcesso {
  titulo: string;
  descricao?: ReactNode;
  /** Leva o foco ao título ao abrir, para um Enter acidental não acionar um botão. */
  focar?: boolean;
}

/** Título do cartão das telas com a moldura de acesso (também vira o `<title>` da aba). */
export function CabecalhoAcesso({ titulo, descricao, focar = false }: PropsCabecalhoAcesso) {
  const cabecalho = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focar) cabecalho.current?.focus();
  }, [focar]);
  return (
    <div className="mb-5">
      <title>{`${titulo} · ${NOME_PRODUTO}`}</title>
      <h1
        ref={cabecalho}
        tabIndex={focar ? -1 : undefined}
        className="text-[19px] font-[650] tracking-[-0.015em] outline-none"
      >
        {titulo}
      </h1>
      {descricao !== undefined && <p className="mt-1 text-texto-2">{descricao}</p>}
    </div>
  );
}
