import { Check } from 'lucide-react';
import { Fragment, type ReactElement, type ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './base/dropdown-menu';

export type ItemMenuAcoes =
  | {
      tipo?: 'acao';
      rotulo: ReactNode;
      icone?: ReactNode;
      aoSelecionar: () => void;
      /** Ação destrutiva (texto em vermelho). */
      perigo?: boolean;
      desabilitado?: boolean;
      /** Marca o item atual (por exemplo a organização ativa). */
      marcado?: boolean;
      /** Texto à direita, discreto. */
      detalhe?: ReactNode;
    }
  | { tipo: 'separador' }
  | { tipo: 'titulo'; rotulo: ReactNode };

export interface PropsMenuAcoes {
  /** Botão que abre o menu; precisa repassar props e ref (Botao ou `<button>`). */
  gatilho: ReactElement;
  itens: readonly ItemMenuAcoes[];
  alinhamento?: 'start' | 'center' | 'end';
  lado?: 'top' | 'bottom';
  className?: string;
}

/** `.menu`: ações de uma linha, do usuário ou da organização. Setas, Enter e Esc. */
export function MenuAcoes({
  gatilho,
  itens,
  alinhamento = 'end',
  lado = 'bottom',
  className,
}: PropsMenuAcoes) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={gatilho} />
      <DropdownMenuContent
        align={alinhamento}
        side={lado}
        className={cn(
          'w-auto min-w-[190px] rounded-menu bg-superficie p-1 text-texto shadow-pop ring-0',
          className,
        )}
      >
        <DropdownMenuGroup>
          {itens.map((item, indice) => {
            if (item.tipo === 'separador') {
              return <DropdownMenuSeparator key={indice} className="mx-0 my-1 bg-borda" />;
            }
            if (item.tipo === 'titulo') {
              return (
                <DropdownMenuLabel
                  key={indice}
                  className="px-2.5 pt-1.5 pb-1 text-[11.5px] font-normal text-texto-3"
                >
                  {item.rotulo}
                </DropdownMenuLabel>
              );
            }
            return (
              <Fragment key={indice}>
                <DropdownMenuItem
                  variant={item.perigo === true ? 'destructive' : 'default'}
                  disabled={item.desabilitado}
                  onClick={item.aoSelecionar}
                  className={cn(
                    'gap-[9px] rounded-pequeno px-2.5 py-[7px] text-[13.5px] focus:bg-superficie-3 [&_svg]:text-texto-3',
                    item.perigo === true && 'text-perigo [&_svg]:text-perigo',
                  )}
                >
                  {item.icone}
                  <span className="min-w-0 flex-1 truncate">{item.rotulo}</span>
                  {item.detalhe !== undefined && (
                    <span className="text-[12px] text-texto-3">{item.detalhe}</span>
                  )}
                  {item.marcado === true && (
                    <>
                      <Check aria-hidden="true" size={14} className="text-texto" />
                      <span className="sr-only">(atual)</span>
                    </>
                  )}
                </DropdownMenuItem>
              </Fragment>
            );
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
