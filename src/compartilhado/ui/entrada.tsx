import { cva } from 'class-variance-authority';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { useCampo } from './campo-formulario';

/** Classes de `.input`, `.select` e `.textarea` do protótipo. */
export const classesControle = cva(
  'w-full rounded-padrao border border-borda-forte bg-superficie px-3 outline-none transition-[border-color,box-shadow] duration-100 placeholder:text-texto-3 focus:border-destaque focus:shadow-foco-campo focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-superficie-2 disabled:text-texto-2 aria-invalid:border-perigo',
  {
    variants: {
      tamanho: {
        sm: 'h-(--altura-campo-sm) text-[13px]',
        md: 'h-(--altura-campo)',
      },
    },
    defaultVariants: { tamanho: 'md' },
  },
);

export interface PropsEntrada extends Omit<ComponentProps<'input'>, 'size'> {
  tamanho?: 'sm' | 'md';
  /** Ícone decorativo à esquerda (`.input-icon`). */
  icone?: ReactNode;
  /** Conteúdo à direita dentro do campo (por exemplo o botão de mostrar senha). */
  sufixo?: ReactNode;
}

/** `.input`. Dentro de CampoFormulario recebe id, descrição e estado de erro sozinho. */
export function Entrada({ tamanho, icone, sufixo, className, ...props }: PropsEntrada) {
  const campo = useCampo();
  const entrada = (
    <input
      {...campo}
      {...props}
      className={cn(
        classesControle({ tamanho }),
        icone !== undefined && 'pl-[33px]',
        sufixo !== undefined && 'pr-10',
        className,
      )}
    />
  );
  if (icone === undefined && sufixo === undefined) return entrada;
  return (
    <div className="relative">
      {icone !== undefined && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[11px] -translate-y-1/2 text-texto-3 [&_svg]:size-[15px]"
        >
          {icone}
        </span>
      )}
      {entrada}
      {sufixo !== undefined && (
        <span className="absolute top-1/2 right-1 -translate-y-1/2">{sufixo}</span>
      )}
    </div>
  );
}

/** Props de campo cujo valor é controlado pelo próprio componente (documento, dinheiro). */
export type PropsEntradaSemValor = Omit<
  PropsEntrada,
  'value' | 'defaultValue' | 'onChange' | 'type'
>;
