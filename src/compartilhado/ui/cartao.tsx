import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsCartao extends Omit<ComponentProps<'section'>, 'title'> {
  titulo?: ReactNode;
  /** Texto auxiliar ao lado do título (`.card-head .sub`). */
  subtitulo?: ReactNode;
  acoes?: ReactNode;
  /** Falso para conteúdo que encosta na borda (tabela, lista). Padrão: verdadeiro. */
  preenchido?: boolean;
}

/** Contêiner `.card` com cabeçalho opcional. */
export function Cartao({
  titulo,
  subtitulo,
  acoes,
  preenchido = true,
  className,
  children,
  ...props
}: PropsCartao) {
  const temCabecalho = titulo !== undefined || acoes !== undefined;
  return (
    <section
      className={cn('rounded-cartao border border-borda bg-superficie', className)}
      {...props}
    >
      {temCabecalho && (
        <header className="flex items-center justify-between gap-3 border-b border-borda px-[18px] py-3.5">
          <div className="min-w-0">
            {titulo !== undefined && <h3 className="text-sm font-semibold">{titulo}</h3>}
            {subtitulo !== undefined && <p className="text-[12.5px] text-texto-3">{subtitulo}</p>}
          </div>
          {acoes !== undefined && <div className="flex items-center gap-2">{acoes}</div>}
        </header>
      )}
      <div className={cn(preenchido && 'p-[18px]')}>{children}</div>
    </section>
  );
}
