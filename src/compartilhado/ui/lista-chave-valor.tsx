import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface ItemChaveValor {
  chave: ReactNode;
  valor: ReactNode;
}

export interface PropsListaChaveValor {
  itens: readonly ItemChaveValor[];
  className?: string;
}

/** `.kv`: detalhes em duas colunas (rótulo e valor). */
export function ListaChaveValor({ itens, className }: PropsListaChaveValor) {
  return (
    <dl
      className={cn(
        'm-0 grid grid-cols-[100px_1fr] gap-x-3.5 gap-y-2.5 text-[13.5px] sm:grid-cols-[130px_1fr]',
        className,
      )}
    >
      {itens.map((item, indice) => (
        <div key={indice} className="contents">
          <dt className="text-texto-2">{item.chave}</dt>
          <dd className="m-0 min-w-0 break-words">{item.valor}</dd>
        </div>
      ))}
    </dl>
  );
}
