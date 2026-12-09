import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from './base/popover';

export interface PropsPainelFlutuante {
  /** Botão que abre o painel; precisa repassar props e ref. */
  gatilho: ReactElement;
  titulo: ReactNode;
  /** Ações no cabeçalho do painel (por exemplo "Marcar como lidas"). */
  acoes?: ReactNode;
  children: ReactNode;
  /** Rodapé fixo abaixo da lista (por exemplo "Ver todas"). */
  rodape?: ReactNode;
  aberto?: boolean;
  aoMudarAberto?: (aberto: boolean) => void;
  alinhamento?: 'start' | 'center' | 'end';
  className?: string;
}

/** `.menu` em forma de painel (notificações, filtros avançados). Esc fecha. */
export function PainelFlutuante({
  gatilho,
  titulo,
  acoes,
  children,
  rodape,
  aberto,
  aoMudarAberto,
  alinhamento = 'end',
  className,
}: PropsPainelFlutuante) {
  return (
    <Popover
      {...(aberto !== undefined && { open: aberto })}
      {...(aoMudarAberto !== undefined && {
        onOpenChange: (proximo: boolean) => {
          aoMudarAberto(proximo);
        },
      })}
    >
      <PopoverTrigger render={gatilho} />
      <PopoverContent
        align={alinhamento}
        sideOffset={6}
        className={cn(
          'w-[360px] max-w-[calc(100vw-24px)] gap-0 rounded-menu bg-superficie p-0 text-texto shadow-pop ring-0',
          className,
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-borda px-4 py-3">
          <PopoverTitle className="text-sm font-semibold">{titulo}</PopoverTitle>
          {acoes}
        </div>
        <div className="max-h-[420px] overflow-y-auto">{children}</div>
        {rodape !== undefined && (
          <div className="border-t border-borda px-4 py-2.5 text-[13px]">{rodape}</div>
        )}
      </PopoverContent>
    </Popover>
  );
}
