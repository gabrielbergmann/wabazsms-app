import type { ComponentProps } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { useCampo } from './campo-formulario';
import { classesControle } from './entrada';

export interface OpcaoSelecao {
  valor: string;
  rotulo: string;
  desabilitada?: boolean;
}

export interface PropsSelecao extends Omit<ComponentProps<'select'>, 'size' | 'children'> {
  opcoes: readonly OpcaoSelecao[];
  /** Primeira opção vazia (valor ""), por exemplo "Selecione". */
  textoVazio?: string;
  tamanho?: 'sm' | 'md';
}

/** `.select` nativo (melhor acessibilidade e teclado no celular). */
export function Selecao({ opcoes, textoVazio, tamanho, className, ...props }: PropsSelecao) {
  const campo = useCampo();
  return (
    <div className="relative">
      <select
        {...campo}
        {...props}
        className={cn(classesControle({ tamanho }), 'appearance-none pr-8', className)}
      >
        {textoVazio !== undefined && <option value="">{textoVazio}</option>}
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor} disabled={opcao.desabilitada}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="pointer-events-none absolute top-1/2 right-[11px] size-3 -translate-y-1/2 fill-none stroke-texto-3 stroke-[2.5]"
      >
        <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
