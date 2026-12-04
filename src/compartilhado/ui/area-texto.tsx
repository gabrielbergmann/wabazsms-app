import type { ComponentProps } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { useCampo } from './campo-formulario';
import { classesControle } from './entrada';

export type PropsAreaTexto = ComponentProps<'textarea'>;

/** `.textarea`. */
export function AreaTexto({ className, rows = 3, ...props }: PropsAreaTexto) {
  const campo = useCampo();
  return (
    <textarea
      {...campo}
      rows={rows}
      {...props}
      className={cn(classesControle(), 'h-auto min-h-[72px] resize-y px-3 py-2', className)}
    />
  );
}
