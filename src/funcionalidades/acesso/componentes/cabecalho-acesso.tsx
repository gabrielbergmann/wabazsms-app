import type { ReactNode } from 'react';
import { NOME_PRODUTO } from '@/compartilhado/ui/cabecalho-pagina';

export interface PropsCabecalhoAcesso {
  titulo: string;
  descricao?: ReactNode;
}

/** Título do cartão das telas de acesso (também vira o `<title>` da aba). */
export function CabecalhoAcesso({ titulo, descricao }: PropsCabecalhoAcesso) {
  return (
    <div className="mb-5">
      <title>{`${titulo} · ${NOME_PRODUTO}`}</title>
      <h1 className="text-[19px] font-[650] tracking-[-0.015em]">{titulo}</h1>
      {descricao !== undefined && <p className="mt-1 text-texto-2">{descricao}</p>}
    </div>
  );
}
