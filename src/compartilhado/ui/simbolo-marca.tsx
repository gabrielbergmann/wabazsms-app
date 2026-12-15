import { cn } from '@/compartilhado/utilitarios/cn';

export interface PropsSimboloMarca {
  className?: string;
}

/**
 * Símbolo do WabazSMS: chip de SIM verde com o chip dourado. Mesmo desenho do site
 * (`wabazsms-landing/app/componentes/ui/marca-logo.tsx`), do favicon e do e-mail.
 * Decorativo: o nome do produto ou da organização aparece ao lado.
 */
export function SimboloMarca({ className }: PropsSimboloMarca) {
  return (
    <svg aria-hidden="true" viewBox="0 0 28 28" className={cn('size-[26px] shrink-0', className)}>
      <path
        d="M3 1h16l6 6v18a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2Z"
        className="fill-logo"
      />
      <rect x="6.5" y="9" width="15" height="12" rx="2" className="fill-logo-chip" />
      <path
        d="M6.5 13h5m5 0h5M6.5 17h5m5 0h5M11.5 9v12m5-12v12"
        className="stroke-logo-chip-linha"
        strokeWidth="1"
      />
    </svg>
  );
}
