import { BotaoCopiar } from './botao-copiar';
import { Carregando } from './carregando';

export interface PropsCaixaCodigo {
  /** Código recebido; `null` enquanto espera. */
  codigo: string | null;
  rotulo?: string;
  textoAguardando?: string;
}

/** `.code-box`: código do SMS em fonte mono grande, com copiar. */
export function CaixaCodigo({
  codigo,
  rotulo = 'Código recebido',
  textoAguardando = 'Aguardando código…',
}: PropsCaixaCodigo) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-cartao border border-dashed border-borda-forte bg-superficie-2 px-[18px] py-4">
      <div className="min-w-0">
        <p className="text-[12.5px] text-texto-2">{rotulo}</p>
        {codigo === null ? (
          <>
            <p
              aria-hidden="true"
              className="font-mono text-[24px] font-semibold tracking-[0.3em] text-texto-3 sm:text-[30px]"
            >
              ••••••
            </p>
            <Carregando rotulo={textoAguardando} mostrarRotulo className="text-[12.5px]" />
          </>
        ) : (
          <p
            className="font-mono text-[24px] font-semibold tracking-[0.14em] sm:text-[30px]"
            aria-live="polite"
          >
            {codigo}
          </p>
        )}
      </div>
      {codigo !== null && <BotaoCopiar texto={codigo} rotulo="Copiar código" />}
    </div>
  );
}
