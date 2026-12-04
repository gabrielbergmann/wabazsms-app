import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './base/dialog';

export interface PropsModal {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  titulo: ReactNode;
  descricao?: ReactNode;
  children?: ReactNode;
  /** Botões do rodapé (`.modal-foot`). */
  rodape?: ReactNode;
  tamanho?: 'md' | 'lg';
  /** Impede fechar por Esc ou clique fora (por exemplo durante o envio). */
  bloquearFechamento?: boolean;
}

/**
 * `.overlay` + `.modal`: diálogo com foco preso, Esc fecha e o foco volta ao gatilho
 * (Base UI). O título dá nome ao diálogo (`aria-labelledby`).
 */
export function Modal({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  children,
  rodape,
  tamanho = 'md',
  bloquearFechamento = false,
}: PropsModal) {
  return (
    <Dialog
      open={aberto}
      onOpenChange={(proximo) => {
        if (bloquearFechamento && !proximo) return;
        aoMudarAberto(proximo);
      }}
    >
      <DialogContent
        showCloseButton={!bloquearFechamento}
        overlayClassName="z-[80] bg-sobreposicao supports-backdrop-filter:backdrop-blur-none"
        className={cn(
          'z-[80] flex max-h-[calc(100vh-40px)] w-[calc(100%-40px)] flex-col gap-0 rounded-modal bg-superficie p-0 text-sm text-texto shadow-pop ring-0',
          tamanho === 'md' ? 'max-w-[480px] sm:max-w-[480px]' : 'max-w-[600px] sm:max-w-[600px]',
        )}
      >
        <div className="flex flex-col gap-0.5 px-5 pt-[18px] pb-1 pr-12">
          <DialogTitle className="text-base leading-snug font-[620] tracking-[-0.01em]">
            {titulo}
          </DialogTitle>
          {descricao !== undefined && (
            <DialogDescription className="text-[13.5px] text-texto-2">
              {descricao}
            </DialogDescription>
          )}
        </div>
        {children !== undefined && <div className="overflow-y-auto px-5 py-4">{children}</div>}
        {rodape !== undefined && (
          <div className="flex justify-end gap-2 rounded-b-modal border-t border-borda bg-fundo px-5 pt-3 pb-4">
            {rodape}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
