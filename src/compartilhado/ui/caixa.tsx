import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsCaixa extends Omit<
  ComponentProps<'input'>,
  'type' | 'checked' | 'onChange' | 'children'
> {
  marcado: boolean;
  aoMudar: (marcado: boolean) => void;
  rotulo: ReactNode;
  descricao?: ReactNode;
}

/** `.check`: caixa de seleção nativa com rótulo clicável. */
export function Caixa({ marcado, aoMudar, rotulo, descricao, className, ...props }: PropsCaixa) {
  const id = useId();
  return (
    <div className={cn('flex items-start gap-2.5', className)}>
      <input
        id={id}
        type="checkbox"
        checked={marcado}
        onChange={(evento) => {
          aoMudar(evento.target.checked);
        }}
        aria-describedby={descricao !== undefined ? `${id}-descricao` : undefined}
        className="mt-0.5 size-4 shrink-0 accent-destaque"
        {...props}
      />
      <div className="min-w-0">
        <label htmlFor={id} className="text-[13.5px]">
          {rotulo}
        </label>
        {descricao !== undefined && (
          <p id={`${id}-descricao`} className="text-[12.5px] text-texto-3">
            {descricao}
          </p>
        )}
      </div>
    </div>
  );
}
