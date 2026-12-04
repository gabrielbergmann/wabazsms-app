import { ChevronDown, Search } from 'lucide-react';
import { useId, useState } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { Popover, PopoverContent, PopoverTrigger } from './base/popover';

export interface OpcaoSeletor {
  valor: string;
  rotulo: string;
}

interface PropsComuns {
  /** Nome do filtro, mostrado no botão ("Status") e lido pelos leitores de tela. */
  rotulo: string;
  opcoes: readonly OpcaoSeletor[];
  /** Mostra um campo de busca acima das opções. */
  comBusca?: boolean;
  /** Texto do botão quando nada está escolhido. Padrão: "Todos". */
  textoTodos?: string;
  tamanho?: 'sm' | 'md';
  className?: string;
}

export interface PropsSeletorUnico extends PropsComuns {
  multiplo?: false;
  /** `''` = nenhum. */
  valor: string;
  aoMudar: (valor: string) => void;
}

export interface PropsSeletorMultiplo extends PropsComuns {
  multiplo: true;
  valor: readonly string[];
  aoMudar: (valores: string[]) => void;
}

export type PropsSeletorDropdown = PropsSeletorUnico | PropsSeletorMultiplo;

function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function resumo(props: PropsSeletorDropdown): string {
  const todos = props.textoTodos ?? 'Todos';
  const escolhidos =
    props.multiplo === true ? props.valor : props.valor === '' ? [] : [props.valor];
  if (escolhidos.length === 0) return todos;
  if (escolhidos.length > 1) return `${escolhidos.length} selecionados`;
  return props.opcoes.find((opcao) => opcao.valor === escolhidos[0])?.rotulo ?? todos;
}

/**
 * `.select` + `.menu`: filtro de seleção única ou múltipla, com busca opcional.
 * As opções são rádios ou caixas nativas dentro de um `fieldset`, então o teclado e os
 * leitores de tela funcionam sem truques.
 */
export function SeletorDropdown(props: PropsSeletorDropdown) {
  const { rotulo, opcoes, comBusca = false, tamanho = 'sm', className } = props;
  const [busca, definirBusca] = useState('');
  const id = useId();
  const visiveis =
    busca === ''
      ? opcoes
      : opcoes.filter((opcao) => normalizar(opcao.rotulo).includes(normalizar(busca)));

  function marcado(valor: string) {
    return props.multiplo === true ? props.valor.includes(valor) : props.valor === valor;
  }

  function alternar(valor: string) {
    if (props.multiplo === true) {
      props.aoMudar(
        props.valor.includes(valor)
          ? props.valor.filter((item) => item !== valor)
          : [...props.valor, valor],
      );
    } else {
      props.aoMudar(valor);
    }
  }

  const temEscolha = props.multiplo === true ? props.valor.length > 0 : props.valor !== '';

  return (
    <Popover
      onOpenChange={(aberto: boolean) => {
        if (!aberto) definirBusca('');
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-padrao border border-borda-forte bg-superficie px-3 text-[13px] whitespace-nowrap hover:bg-superficie-2',
              tamanho === 'sm' ? 'h-(--altura-campo-sm)' : 'h-(--altura-campo)',
              className,
            )}
          />
        }
      >
        <span className="text-texto-2">{rotulo}:</span>{' '}
        <span className={cn('font-medium', !temEscolha && 'text-texto-2')}>{resumo(props)}</span>
        <ChevronDown aria-hidden="true" size={14} className="text-texto-3" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-64 gap-1 rounded-menu bg-superficie p-1 text-texto shadow-pop ring-0"
      >
        {comBusca && (
          <div className="relative p-1">
            <Search
              aria-hidden="true"
              size={14}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-texto-3"
            />
            <input
              type="search"
              aria-label={`Buscar em ${rotulo}`}
              value={busca}
              onChange={(evento) => {
                definirBusca(evento.target.value);
              }}
              placeholder="Buscar…"
              className="h-(--altura-campo-sm) w-full rounded-pequeno border border-borda-forte bg-superficie pr-2 pl-8 text-[13px] outline-none focus:border-destaque focus:shadow-foco-campo"
            />
          </div>
        )}
        <fieldset className="m-0 max-h-64 min-w-0 overflow-y-auto border-0 p-0">
          <legend className="sr-only">{rotulo}</legend>
          {props.multiplo !== true && (
            <OpcaoLista
              id={`${id}-todos`}
              nome={id}
              tipo="radio"
              rotulo={props.textoTodos ?? 'Todos'}
              marcado={props.valor === ''}
              aoMudar={() => {
                props.aoMudar('');
              }}
            />
          )}
          {visiveis.map((opcao, indice) => (
            <OpcaoLista
              key={opcao.valor}
              id={`${id}-${String(indice)}`}
              nome={id}
              tipo={props.multiplo === true ? 'checkbox' : 'radio'}
              rotulo={opcao.rotulo}
              marcado={marcado(opcao.valor)}
              aoMudar={() => {
                alternar(opcao.valor);
              }}
            />
          ))}
          {visiveis.length === 0 && (
            <p className="px-2.5 py-2 text-[13px] text-texto-3">Nada encontrado.</p>
          )}
        </fieldset>
        {props.multiplo === true && props.valor.length > 0 && (
          <button
            type="button"
            className="w-full rounded-pequeno px-2.5 py-1.5 text-left text-[13px] text-texto-2 hover:bg-superficie-3"
            onClick={() => {
              props.aoMudar([]);
            }}
          >
            Limpar seleção
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface PropsOpcaoLista {
  id: string;
  nome: string;
  tipo: 'radio' | 'checkbox';
  rotulo: string;
  marcado: boolean;
  aoMudar: () => void;
}

function OpcaoLista({ id, nome, tipo, rotulo, marcado, aoMudar }: PropsOpcaoLista) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center gap-[9px] rounded-pequeno px-2.5 py-[7px] text-[13.5px] hover:bg-superficie-3 has-focus-visible:bg-superficie-3"
    >
      <input
        id={id}
        name={nome}
        type={tipo}
        checked={marcado}
        onChange={aoMudar}
        className="size-4 accent-destaque"
      />
      {rotulo}
    </label>
  );
}
