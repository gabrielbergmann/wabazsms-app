import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';

export interface PropsEstadoVazio {
  titulo: string;
  descricao?: ReactNode;
  icone?: ReactNode;
  acao?: ReactNode;
}

/** `.empty`: lista ou tela sem conteúdo, com próxima ação. */
export function EstadoVazio({ titulo, descricao, icone, acao }: PropsEstadoVazio) {
  return (
    <div className="px-6 py-14 text-center text-texto-2">
      <div
        aria-hidden="true"
        className="mx-auto mb-3.5 grid size-10 place-items-center rounded-menu bg-superficie-3 text-texto-3"
      >
        {icone ?? <Inbox size={18} />}
      </div>
      <h4 className="mb-1 text-[14.5px] font-semibold text-texto">{titulo}</h4>
      {descricao !== undefined && <p className="mx-auto max-w-md">{descricao}</p>}
      {acao !== undefined && <div className="mt-4 flex justify-center gap-2">{acao}</div>}
    </div>
  );
}
