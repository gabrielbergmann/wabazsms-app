import { cva, type VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

/** Classes do `.btn` do protótipo. Também servem para link com cara de botão. */
export const classesBotao = cva(
  'inline-flex shrink-0 items-center justify-center gap-[7px] whitespace-nowrap rounded-padrao border font-medium transition-[background-color,border-color,transform] duration-100 active:translate-y-[0.5px] disabled:cursor-not-allowed disabled:opacity-45 aria-disabled:cursor-not-allowed aria-disabled:opacity-45 [&_svg]:shrink-0',
  {
    variants: {
      variante: {
        secundario: 'border-borda-forte bg-superficie text-texto hover:bg-superficie-2',
        primario: 'border-texto bg-texto text-texto-inverso hover:bg-texto-hover',
        destaque: 'border-destaque bg-destaque text-texto-inverso hover:bg-destaque-hover',
        fantasma:
          'border-transparent bg-transparent text-texto-2 hover:bg-superficie-3 hover:text-texto',
        perigo: 'border-perigo-borda bg-superficie text-perigo hover:bg-perigo-suave',
        perigoSolido: 'border-perigo bg-perigo text-texto-inverso hover:opacity-90',
      },
      tamanho: {
        sm: 'h-(--altura-botao-sm) px-2.5 text-[13px]',
        md: 'h-(--altura-botao) px-[13px] text-[13.5px]',
        lg: 'h-(--altura-botao-lg) px-[18px] text-[14.5px]',
        icone: 'size-(--altura-botao-icone) p-0',
        iconeSm: 'size-(--altura-botao-sm) p-0',
      },
    },
    defaultVariants: { variante: 'secundario', tamanho: 'md' },
  },
);

export type VarianteBotao = NonNullable<VariantProps<typeof classesBotao>['variante']>;
export type TamanhoBotao = NonNullable<VariantProps<typeof classesBotao>['tamanho']>;

export interface PropsBotao extends ComponentProps<'button'> {
  variante?: VarianteBotao | undefined;
  tamanho?: TamanhoBotao | undefined;
  /** Mostra o indicador e bloqueia novos cliques (evita envio duplo). */
  carregando?: boolean;
  /** Ícone antes do texto. Botão só com ícone precisa de `aria-label`. */
  icone?: ReactNode;
}

export function Botao({
  variante,
  tamanho,
  carregando = false,
  icone,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: PropsBotao) {
  return (
    <button
      type={type}
      className={cn(classesBotao({ variante, tamanho }), className)}
      disabled={disabled === true || carregando}
      aria-busy={carregando || undefined}
      {...props}
    >
      {carregando ? (
        <LoaderCircle aria-hidden="true" className="size-[15px] animate-spin" />
      ) : (
        icone
      )}
      {children}
    </button>
  );
}
