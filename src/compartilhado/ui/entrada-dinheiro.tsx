import { cn } from '@/compartilhado/utilitarios/cn';
import {
  centavosParaTexto,
  mascararDinheiro,
  reaisParaCentavos,
} from '@/compartilhado/utilitarios/dinheiro';
import { Entrada, type PropsEntradaSemValor } from './entrada';

export interface PropsEntradaDinheiro extends PropsEntradaSemValor {
  /** Valor em centavos inteiros; `null` quando vazio. */
  valorCentavos: number | null;
  aoMudar: (centavos: number | null) => void;
}

/** Valor em reais digitado como no caixa eletrônico; devolve centavos inteiros. */
export function EntradaDinheiro({ valorCentavos, aoMudar, ...props }: PropsEntradaDinheiro) {
  return (
    <Entrada
      inputMode="numeric"
      autoComplete="off"
      icone={<span className="text-[13px] font-medium">R$</span>}
      {...props}
      type="text"
      className={cn('num', props.className)}
      value={valorCentavos === null ? '' : centavosParaTexto(valorCentavos)}
      onChange={(evento) => {
        aoMudar(reaisParaCentavos(mascararDinheiro(evento.target.value)));
      }}
    />
  );
}
