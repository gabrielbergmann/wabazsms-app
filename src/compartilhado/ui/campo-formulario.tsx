import { createContext, use, useId, type ReactNode } from 'react';
import { cn } from '@/compartilhado/utilitarios/cn';

/** Ligações acessíveis que o campo entrega ao controle (Entrada, Selecao, AreaTexto...). */
export interface LigacaoCampo {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
}

const ContextoCampo = createContext<LigacaoCampo | null>(null);

/** Usado pelos controles do catálogo; fora de um CampoFormulario devolve `null`. */
export function useCampo(): LigacaoCampo | null {
  return use(ContextoCampo);
}

export interface PropsCampoFormulario {
  rotulo: ReactNode;
  dica?: ReactNode;
  /** Mensagem de erro (do Zod ou do `erros[]` do Problem Details). */
  erro?: string | undefined;
  obrigatorio?: boolean;
  /** Ação ao lado do rótulo, por exemplo "Esqueci a senha". */
  acaoRotulo?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** `.field`: rótulo, controle, dica e erro ligados por `htmlFor` e `aria-describedby`. */
export function CampoFormulario({
  rotulo,
  dica,
  erro,
  obrigatorio = false,
  acaoRotulo,
  className,
  children,
}: PropsCampoFormulario) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;
  const temErro = erro !== undefined && erro !== '';
  const descritores = [dica !== undefined ? idDica : null, temErro ? idErro : null]
    .filter((item) => item !== null)
    .join(' ');

  const ligacao: LigacaoCampo = {
    id,
    ...(descritores !== '' && { 'aria-describedby': descritores }),
    ...(temErro && { 'aria-invalid': true as const }),
    ...(obrigatorio && { 'aria-required': true as const }),
  };

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium">
          {rotulo}
          {obrigatorio && (
            <span aria-hidden="true" className="text-perigo">
              {' '}
              *
            </span>
          )}
        </label>
        {acaoRotulo}
      </div>
      <ContextoCampo value={ligacao}>{children}</ContextoCampo>
      {dica !== undefined && (
        <p id={idDica} className="text-[12.5px] text-texto-3">
          {dica}
        </p>
      )}
      {temErro && (
        <p id={idErro} className="text-[12.5px] text-perigo">
          {erro}
        </p>
      )}
    </div>
  );
}
