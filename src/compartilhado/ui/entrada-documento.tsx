import { mascararDocumento } from '@/compartilhado/utilitarios/documento';
import { Entrada, type PropsEntradaSemValor } from './entrada';

export interface PropsEntradaDocumento extends PropsEntradaSemValor {
  valor: string;
  /** Recebe o texto já com a máscara de CPF ou CNPJ (o CNPJ pode ter letras). */
  aoMudar: (valor: string) => void;
}

/** CPF ou CNPJ (inclusive alfanumérico), com máscara aplicada ao digitar. */
export function EntradaDocumento({ valor, aoMudar, ...props }: PropsEntradaDocumento) {
  return (
    <Entrada
      autoComplete="off"
      spellCheck={false}
      maxLength={18}
      {...props}
      type="text"
      value={valor}
      onChange={(evento) => {
        aoMudar(mascararDocumento(evento.target.value));
      }}
    />
  );
}
