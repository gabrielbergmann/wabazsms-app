import { Check, Copy } from 'lucide-react';
import { useCopiar } from '@/compartilhado/hooks/use-copiar';
import { Botao, type TamanhoBotao, type VarianteBotao } from './botao';

export interface PropsBotaoCopiar {
  /** Texto copiado para a área de transferência. */
  texto: string;
  rotulo?: string;
  rotuloCopiado?: string;
  /** Só o ícone; o rótulo vira `aria-label`. */
  somenteIcone?: boolean;
  variante?: VarianteBotao | undefined;
  tamanho?: TamanhoBotao | undefined;
  className?: string;
}

/** Botão "Copiar" do protótipo: troca para "Copiado" por 2 s e anuncia a troca. */
export function BotaoCopiar({
  texto,
  rotulo = 'Copiar',
  rotuloCopiado = 'Copiado',
  somenteIcone = false,
  variante,
  tamanho,
  className,
}: PropsBotaoCopiar) {
  const { copiado, copiar } = useCopiar();
  const rotuloAtual = copiado ? rotuloCopiado : rotulo;
  const icone = copiado ? (
    <Check aria-hidden="true" size={15} className="text-destaque" />
  ) : (
    <Copy aria-hidden="true" size={15} />
  );
  return (
    <>
      <Botao
        variante={variante}
        tamanho={tamanho ?? (somenteIcone ? 'icone' : 'sm')}
        icone={icone}
        aria-label={somenteIcone ? rotuloAtual : undefined}
        className={className}
        onClick={() => {
          void copiar(texto);
        }}
      >
        {somenteIcone ? null : rotuloAtual}
      </Botao>
      <span className="sr-only" aria-live="polite">
        {copiado ? 'Copiado para a área de transferência.' : ''}
      </span>
    </>
  );
}
