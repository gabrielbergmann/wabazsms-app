import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export type TomSelo = 'neutro' | 'sucesso' | 'erro' | 'alerta' | 'info' | 'contorno';

/** Configuração de um valor de enum no selo (mapas em compartilhado/dominio). */
export interface ConfigSelo {
  rotulo: string;
  tom: TomSelo;
  pulsar?: boolean;
}

const estilos = {
  neutro: 'bg-superficie-3 text-texto-2',
  sucesso: 'bg-destaque-suave text-destaque',
  erro: 'bg-perigo-suave text-perigo',
  alerta: 'bg-alerta-suave text-alerta',
  info: 'bg-info-suave text-info',
  contorno: 'border-borda-forte bg-transparent text-texto-2',
} as const satisfies Record<TomSelo, string>;

export interface PropsSeloStatus {
  tom?: TomSelo;
  children: ReactNode;
  /** Ponto colorido antes do texto. */
  ponto?: boolean;
  /** Ponto pulsante para estado em andamento (implica `ponto`). */
  pulsar?: boolean;
  className?: string;
}

/** `.badge`: o texto sempre diz o estado; a cor só reforça. */
export function SeloStatus({
  tom = 'neutro',
  children,
  ponto = false,
  pulsar = false,
  className,
}: PropsSeloStatus) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-transparent px-2 py-px text-xs leading-5 font-medium whitespace-nowrap',
        estilos[tom],
        className,
      )}
    >
      {(ponto || pulsar) && (
        <i
          aria-hidden="true"
          className={cn(
            'inline-block size-1.5 rounded-full bg-current',
            pulsar && 'animate-pulsar',
          )}
        />
      )}
      {children}
    </span>
  );
}
