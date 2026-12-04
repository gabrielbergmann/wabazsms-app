import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsCartaoMetrica {
  rotulo: string;
  icone?: ReactNode;
  valor: ReactNode;
  /** Linha de baixo (`.stat .d`), por exemplo "R$ 13,00 reservado". */
  detalhe?: ReactNode;
  /** Pinta o detalhe como variação positiva ou negativa (o texto continua dizendo qual é). */
  tendencia?: 'alta' | 'baixa';
}

/** `.stat`: rótulo com ícone, valor grande e detalhe opcional. */
export function CartaoMetrica({ rotulo, icone, valor, detalhe, tendencia }: PropsCartaoMetrica) {
  return (
    <section className="rounded-cartao border border-borda bg-superficie px-[18px] py-4">
      <h3 className="flex items-center gap-2 text-[13px] font-normal text-texto-2 [&_svg]:size-[15px] [&_svg]:text-texto-3">
        {icone}
        {rotulo}
      </h3>
      <p className="num mt-2 text-[26px] leading-[1.1] font-[620] tracking-[-0.03em]">{valor}</p>
      {detalhe !== undefined && (
        <p
          className={cn(
            'mt-1.5 flex items-center gap-1.5 text-[12.5px] text-texto-3',
            tendencia === 'alta' && 'font-medium text-destaque',
            tendencia === 'baixa' && 'font-medium text-perigo',
          )}
        >
          {detalhe}
        </p>
      )}
    </section>
  );
}
