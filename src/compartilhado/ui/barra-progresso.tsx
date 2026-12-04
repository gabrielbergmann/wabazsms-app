import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsBarraProgresso {
  /** De 0 a 100. */
  valor: number;
  rotulo: string;
  /** Texto lido pelo leitor de tela no lugar do número (por exemplo "3 de 5"). */
  textoValor?: string;
  className?: string;
}

/** `.progress`: barra fina de progresso. */
export function BarraProgresso({ valor, rotulo, textoValor, className }: PropsBarraProgresso) {
  const limitado = Math.min(100, Math.max(0, valor));
  return (
    <div
      role="progressbar"
      aria-label={rotulo}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={limitado}
      aria-valuetext={textoValor}
      className={cn('h-[5px] overflow-hidden rounded-full bg-superficie-3', className)}
    >
      <div
        className="h-full rounded-full bg-destaque transition-[width] duration-400"
        style={{ width: `${String(limitado)}%` }}
      />
    </div>
  );
}
