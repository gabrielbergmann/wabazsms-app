import { LoaderCircle } from 'lucide-react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsCarregando {
  rotulo?: string;
  /** Mostra o rótulo ao lado do indicador (senão ele só é lido por leitor de tela). */
  mostrarRotulo?: boolean;
  className?: string;
}

/** `.spin`: indicador em linha, com texto para leitores de tela. */
export function Carregando({
  rotulo = 'Carregando…',
  mostrarRotulo = false,
  className,
}: PropsCarregando) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-texto-2', className)}>
      <LoaderCircle aria-hidden="true" size={16} className="animate-spin" />
      <span className={cn(!mostrarRotulo && 'sr-only')}>{rotulo}</span>
    </span>
  );
}
