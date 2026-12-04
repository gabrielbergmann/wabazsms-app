import { useId, type ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsGrupoEscolha {
  /** Pergunta do grupo; vira a `legend` do `fieldset`. */
  legenda: ReactNode;
  ocultarLegenda?: boolean;
  className?: string;
  children: ReactNode;
}

/** Agrupa cartões de Escolha (mesmo `nome`) num `fieldset` com legenda. */
export function GrupoEscolha({
  legenda,
  ocultarLegenda = false,
  className,
  children,
}: PropsGrupoEscolha) {
  return (
    <fieldset className={cn('m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0', className)}>
      <legend className={cn('mb-2 text-[13px] font-medium', ocultarLegenda && 'sr-only')}>
        {legenda}
      </legend>
      {children}
    </fieldset>
  );
}

export interface PropsEscolha {
  /** Nome do grupo de rádio (o mesmo em todas as escolhas do grupo). */
  nome: string;
  valor: string;
  selecionada: boolean;
  aoSelecionar: (valor: string) => void;
  titulo: ReactNode;
  descricao?: ReactNode;
  icone?: ReactNode;
  /** Informação à direita, por exemplo o preço. */
  adorno?: ReactNode;
  desabilitada?: boolean;
}

/** `.choice`: cartão de opção única, com rádio nativo por baixo (teclado e leitor de tela). */
export function Escolha({
  nome,
  valor,
  selecionada,
  aoSelecionar,
  titulo,
  descricao,
  icone,
  adorno,
  desabilitada = false,
}: PropsEscolha) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className={cn(
        'relative flex w-full cursor-pointer items-start gap-3.5 rounded-cartao border border-borda bg-superficie px-4 py-3.5 text-left transition-[border-color,box-shadow] duration-100 hover:border-borda-forte has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-destaque',
        selecionada && 'border-texto shadow-selecionado hover:border-texto',
        desabilitada && 'cursor-not-allowed bg-superficie-2 opacity-55 hover:border-borda',
      )}
    >
      <input
        id={id}
        type="radio"
        name={nome}
        value={valor}
        checked={selecionada}
        disabled={desabilitada}
        onChange={() => {
          aoSelecionar(valor);
        }}
        aria-describedby={descricao !== undefined ? `${id}-descricao` : undefined}
        className="sr-only"
      />
      {icone !== undefined && (
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 place-items-center rounded-icone border border-borda bg-superficie-2 text-texto-2"
        >
          {icone}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{titulo}</span>
        {descricao !== undefined && (
          <span id={`${id}-descricao`} className="block text-[13px] text-texto-2">
            {descricao}
          </span>
        )}
      </span>
      {adorno !== undefined && <span className="shrink-0 font-medium">{adorno}</span>}
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-borda-forte',
          selecionada &&
            'border-texto bg-texto after:size-1.5 after:rounded-full after:bg-superficie',
        )}
      />
    </label>
  );
}
