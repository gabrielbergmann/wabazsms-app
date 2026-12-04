import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface OpcaoSegmentado<Valor extends string> {
  valor: Valor;
  rotulo: ReactNode;
  icone?: ReactNode;
  contagem?: number;
}

export interface PropsSegmentado<Valor extends string> {
  /** Nome do grupo para leitores de tela. */
  rotulo: string;
  opcoes: readonly OpcaoSegmentado<Valor>[];
  valor: Valor;
  aoMudar: (valor: Valor) => void;
  className?: string;
}

/** `.seg`: alterna entre visões da mesma lista (botões com `aria-pressed`). */
export function Segmentado<Valor extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  className,
}: PropsSegmentado<Valor>) {
  return (
    <div
      role="group"
      aria-label={rotulo}
      className={cn('inline-flex gap-0.5 rounded-padrao bg-superficie-3 p-0.5', className)}
    >
      {opcoes.map((opcao) => {
        const ativo = opcao.valor === valor;
        return (
          <button
            key={opcao.valor}
            type="button"
            aria-pressed={ativo}
            onClick={() => {
              aoMudar(opcao.valor);
            }}
            className={cn(
              'inline-flex min-h-6 items-center gap-1.5 rounded-pequeno border-0 px-[11px] py-1 text-[13px] font-medium text-texto-2 hover:text-texto',
              ativo && 'bg-superficie text-texto shadow-segmento',
            )}
          >
            {opcao.icone}
            {opcao.rotulo}
            {opcao.contagem !== undefined && ' '}
            {opcao.contagem !== undefined && (
              <span className="num text-[11.5px] text-texto-3">{opcao.contagem}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
