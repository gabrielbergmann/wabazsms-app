import { useId, type ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsInterruptor {
  marcado: boolean;
  aoMudar: (marcado: boolean) => void;
  rotulo: ReactNode;
  descricao?: ReactNode;
  desabilitado?: boolean;
  /** Mantém o rótulo só para leitores de tela (o contexto visual já explica). */
  ocultarRotulo?: boolean;
}

/** `.toggle`: liga e desliga uma opção que vale na hora (`role="switch"`). */
export function Interruptor({
  marcado,
  aoMudar,
  rotulo,
  descricao,
  desabilitado = false,
  ocultarRotulo = false,
}: PropsInterruptor) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-5">
      <div className={cn('min-w-0', ocultarRotulo && 'sr-only')}>
        <label htmlFor={id} className="font-medium">
          {rotulo}
        </label>
        {descricao !== undefined && (
          <p id={`${id}-descricao`} className="text-[13px] text-texto-2">
            {descricao}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={marcado}
        aria-describedby={descricao !== undefined ? `${id}-descricao` : undefined}
        disabled={desabilitado}
        onClick={() => {
          aoMudar(!marcado);
        }}
        className={cn(
          'relative h-5 w-[34px] shrink-0 rounded-full border-0 p-0 transition-colors duration-150 disabled:opacity-45',
          marcado ? 'bg-destaque' : 'bg-borda-forte',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-0.5 left-0.5 size-4 rounded-full bg-superficie shadow-botao-interruptor transition-transform duration-150',
            marcado && 'translate-x-3.5',
          )}
        />
      </button>
    </div>
  );
}
