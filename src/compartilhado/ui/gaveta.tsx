import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './base/sheet';

export interface PropsGaveta {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  titulo: ReactNode;
  descricao?: ReactNode;
  children?: ReactNode;
  rodape?: ReactNode;
  /** Direita (padrão: 440 px, detalhe e edição) ou esquerda (largura do menu, menu no celular). */
  lado?: 'direita' | 'esquerda';
  /** Título só para leitores de tela (o conteúdo já se apresenta). */
  ocultarCabecalho?: boolean;
}

/** `.drawer`: painel lateral de 440 px com foco preso; Esc fecha. */
export function Gaveta({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  children,
  rodape,
  lado = 'direita',
  ocultarCabecalho = false,
}: PropsGaveta) {
  return (
    <Sheet open={aberto} onOpenChange={aoMudarAberto}>
      <SheetContent
        side={lado === 'direita' ? 'right' : 'left'}
        showCloseButton={!ocultarCabecalho}
        overlayClassName={cn(
          'z-[80] supports-backdrop-filter:backdrop-blur-none',
          lado === 'direita' ? 'bg-sobreposicao' : 'bg-sobreposicao-menu',
        )}
        className={cn(
          'z-[80] gap-0 border-0 bg-superficie text-sm text-texto shadow-pop',
          lado === 'direita'
            ? 'data-[side=right]:w-full data-[side=right]:max-w-[440px] data-[side=right]:sm:max-w-[440px]'
            : 'data-[side=left]:w-(--largura-menu) data-[side=left]:max-w-none data-[side=left]:sm:max-w-none',
        )}
      >
        <div
          className={cn(
            'flex flex-col gap-0.5 px-5 pt-[18px] pb-1 pr-12',
            ocultarCabecalho && 'sr-only',
          )}
        >
          <SheetTitle className="text-base font-[620] tracking-[-0.01em] text-texto">
            {titulo}
          </SheetTitle>
          {descricao !== undefined && (
            <SheetDescription className="text-[13.5px] text-texto-2">{descricao}</SheetDescription>
          )}
        </div>
        <div className={cn('flex-1 overflow-y-auto', !ocultarCabecalho && 'px-5 py-4')}>
          {children}
        </div>
        {rodape !== undefined && (
          <div className="flex justify-end gap-2 border-t border-borda bg-fundo px-5 pt-3 pb-4">
            {rodape}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
