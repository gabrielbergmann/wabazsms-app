import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';
import { BotaoCopiar } from './botao-copiar';

export type TomAviso = 'alerta' | 'erro' | 'info' | 'sucesso';

const estilos = {
  alerta: 'border-alerta-borda bg-alerta-suave text-alerta-texto',
  erro: 'border-perigo-borda bg-perigo-suave text-perigo-texto',
  info: 'border-info-borda bg-info-suave text-info-texto',
  sucesso: 'border-destaque-borda bg-destaque-suave text-destaque-texto',
} as const satisfies Record<TomAviso, string>;

const icones = {
  alerta: TriangleAlert,
  erro: CircleAlert,
  info: Info,
  sucesso: CircleCheck,
} as const satisfies Record<TomAviso, unknown>;

export interface PropsAviso {
  tom: TomAviso;
  titulo?: ReactNode;
  children?: ReactNode;
  /** Código de rastreio do erro (`rastreio` do Problem Details), com botão de copiar. */
  codigoRastreio?: string | undefined;
  acao?: ReactNode;
  className?: string;
}

/** `.alert`: aviso fixo na tela. Erro usa `role="alert"` para ser lido na hora. */
export function Aviso({ tom, titulo, children, codigoRastreio, acao, className }: PropsAviso) {
  const Icone = icones[tom];
  return (
    <div
      role={tom === 'erro' ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-2.5 rounded-padrao border px-3.5 py-[11px] text-[13.5px]',
        estilos[tom],
        className,
      )}
    >
      <Icone aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        {titulo !== undefined && <p className="font-semibold">{titulo}</p>}
        {children !== undefined && <div>{children}</div>}
        {codigoRastreio !== undefined && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px]">
            <span>
              Código de rastreio: <span className="mono">{codigoRastreio}</span>
            </span>
            <BotaoCopiar
              texto={codigoRastreio}
              somenteIcone
              tamanho="iconeSm"
              variante="fantasma"
              rotulo="Copiar código de rastreio"
            />
          </div>
        )}
      </div>
      {acao}
    </div>
  );
}
