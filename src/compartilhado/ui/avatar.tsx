import { cn } from '@/compartilhado/utilitarios/cn';

/** "Ana Souza" -> "AS"; "ana" -> "A". */
export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  const primeira = partes[0]?.[0] ?? '';
  const ultima = partes.length > 1 ? (partes.at(-1)?.[0] ?? '') : '';
  return `${primeira}${ultima}`.toUpperCase();
}

export interface PropsAvatar {
  nome: string;
  tamanho?: 'md' | 'lg';
  escuro?: boolean;
  className?: string;
}

/** `.avatar`: iniciais do nome. Decorativo: o nome aparece ao lado. */
export function Avatar({ nome, tamanho = 'md', escuro = false, className }: PropsAvatar) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full border font-semibold',
        tamanho === 'md' ? 'size-7 text-[11px]' : 'size-14 text-lg',
        escuro
          ? 'border-avatar-escuro bg-avatar-escuro text-texto-inverso'
          : 'border-borda bg-superficie-3 text-texto-2',
        className,
      )}
    >
      {iniciais(nome)}
    </span>
  );
}
