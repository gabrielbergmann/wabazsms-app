import { cn } from '@/compartilhado/utilitarios/cn';
import { BotaoCopiar } from './botao-copiar';
import { Carregando } from './carregando';

export interface PropsCaixaCodigo {
  /** Código recebido; `null` enquanto espera. */
  codigo: string | null;
  rotulo?: string;
  textoAguardando?: string;
  /** Rótulo do botão de copiar. Padrão: "Copiar código". */
  rotuloCopiar?: string;
  /** Texto copiado, quando difere do exibido (ex.: telefone formatado na tela, E.164 copiado). */
  textoCopiar?: string;
  /** Texto longo (ex.: Pix Copia e Cola) em fonte mono de corpo, quebrando a linha. */
  compacto?: boolean;
}

/** `.code-box`: código do SMS em fonte mono grande, com copiar. */
export function CaixaCodigo({
  codigo,
  rotulo = 'Código recebido',
  textoAguardando = 'Aguardando código…',
  rotuloCopiar = 'Copiar código',
  textoCopiar,
  compacto = false,
}: PropsCaixaCodigo) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-cartao border border-dashed border-borda-forte bg-superficie-2 px-[18px] py-4">
      {/* A região viva existe antes do código chegar, para o leitor de tela anunciá-lo. */}
      <div className="min-w-0" aria-live="polite">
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
            className={cn(
              'font-mono break-all',
              compacto
                ? 'mt-1 text-[12.5px] leading-[1.6]'
                : 'text-[24px] font-semibold tracking-[0.14em] sm:text-[30px]',
            )}
          >
            {codigo}
          </p>
        )}
      </div>
      {codigo !== null && <BotaoCopiar texto={textoCopiar ?? codigo} rotulo={rotuloCopiar} />}
    </div>
  );
}
