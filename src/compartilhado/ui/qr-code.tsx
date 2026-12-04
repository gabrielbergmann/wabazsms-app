import { useMemo } from 'react';
import { encode } from 'uqr';
import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsQrCode {
  /** Texto codificado (por exemplo o `otpauthUri` da 2FA). Nunca sai do navegador. */
  valor: string;
  /** Descrição para leitores de tela. */
  rotulo: string;
  /** Lado em pixels. Padrão: 184. */
  tamanho?: number;
  className?: string;
}

/** Caminho SVG com um quadrado por módulo escuro (um único `<path>`, leve para o DOM). */
export function caminhoModulos(modulos: readonly (readonly boolean[])[]): string {
  const partes: string[] = [];
  for (const [linha, celulas] of modulos.entries()) {
    for (const [coluna, escuro] of celulas.entries()) {
      if (escuro) partes.push(`M${coluna} ${linha}h1v1h-1z`);
    }
  }
  return partes.join('');
}

/** QR Code gerado no navegador com `uqr` (spec 002, ADR-005): o segredo não vai a terceiros. */
export function QrCode({ valor, rotulo, tamanho = 184, className }: PropsQrCode) {
  const qr = useMemo(() => encode(valor, { ecc: 'M', border: 2 }), [valor]);
  return (
    <svg
      role="img"
      aria-label={rotulo}
      width={tamanho}
      height={tamanho}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering="crispEdges"
      className={cn('rounded-padrao border border-borda bg-superficie text-texto', className)}
    >
      <path d={caminhoModulos(qr.data)} fill="currentColor" />
    </svg>
  );
}
