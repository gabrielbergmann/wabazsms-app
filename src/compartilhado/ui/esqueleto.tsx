import { cn } from '@/compartilhado/utilitarios/cn';

const LARGURAS = ['w-11/12', 'w-3/4', 'w-5/6', 'w-2/3'] as const;

export interface PropsEsqueleto {
  /** Quantidade de linhas do esqueleto. */
  linhas?: number;
  rotulo?: string;
  className?: string;
}

/** `.skeleton`: conteúdo carregando com o formato aproximado do que vem. */
export function Esqueleto({ linhas = 3, rotulo = 'Carregando…', className }: PropsEsqueleto) {
  return (
    <div role="status" aria-label={rotulo} className={cn('flex flex-col gap-3', className)}>
      {Array.from({ length: linhas }, (_, indice) => (
        <div key={indice} aria-hidden="true" className={cn('esqueleto', LARGURAS[indice % 4])} />
      ))}
    </div>
  );
}
