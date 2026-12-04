import type { ReactNode } from 'react';

export const NOME_PRODUTO = 'WabazSMS';

export interface PropsCabecalhoPagina {
  titulo: string;
  descricao?: ReactNode;
  acoes?: ReactNode;
}

/** `.page-head`: título da página (também vira o `<title>` da aba), descrição e ações. */
export function CabecalhoPagina({ titulo, descricao, acoes }: PropsCabecalhoPagina) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <title>{`${titulo} · ${NOME_PRODUTO}`}</title>
      <div className="min-w-0">
        <h1 className="text-[22px] font-[650] tracking-[-0.02em]">{titulo}</h1>
        {descricao !== undefined && <p className="mt-0.5 text-texto-2">{descricao}</p>}
      </div>
      {acoes !== undefined && <div className="flex flex-wrap items-center gap-2">{acoes}</div>}
    </div>
  );
}
