import { Clock, ExternalLink, QrCode } from 'lucide-react';
import type { Recarga } from '@/compartilhado/api/gerado/modelos';
import type { ContagemRegressiva } from '@/compartilhado/hooks/use-contagem-regressiva';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraProgresso } from '@/compartilhado/ui/barra-progresso';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CaixaCodigo } from '@/compartilhado/ui/caixa-codigo';
import { Cartao } from '@/compartilhado/ui/cartao';
import { urlExternaSegura } from '@/compartilhado/utilitarios/caminho-seguro';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { useSimularPagamento } from '../hooks/use-simular-pagamento';

export const TEXTO_QR_INDISPONIVEL = 'QR Code indisponível. Use o Pix Copia e Cola.';
export const TEXTO_INSTRUCAO_PIX = 'Escaneie o QR Code ou use o Pix Copia e Cola.';
export const TEXTO_PAGAMENTO_SIMULADO = 'Pagamento simulado. Aguardando a confirmação…';

type PixDaRecarga = NonNullable<Recarga['pix']>;

export interface PropsPagamentoPix {
  recarga: Recarga;
  pix: PixDaRecarga;
  /** Contagem até `expiraEm`, lida pela página (que também decide a expiração, ADR-004). */
  contagem: ContagemRegressiva;
}

/** QR Code como imagem `data:` (RNF04), ou o texto que manda usar o Copia e Cola (RF13). */
function ImagemQrCode({ base64, valor }: { base64: string | null; valor: string }) {
  if (base64 === null) {
    return (
      <div className="grid size-[180px] shrink-0 place-items-center rounded-cartao border border-dashed border-borda-forte bg-superficie-2 p-4 text-center text-[12.5px] text-texto-2">
        <div className="flex flex-col items-center gap-2">
          <QrCode aria-hidden="true" size={28} className="text-texto-3" />
          {TEXTO_QR_INDISPONIVEL}
        </div>
      </div>
    );
  }
  return (
    <img
      src={`data:image/png;base64,${base64}`}
      alt={`QR Code do Pix de ${valor}`}
      width={180}
      height={180}
      className="size-[180px] shrink-0 rounded-cartao border border-borda bg-white p-2"
    />
  );
}

/** Contagem do Pix (RF12): `role="timer"` sem anúncio a cada segundo, com a barra do prazo. */
function ContagemPix({ recarga, contagem }: { recarga: Recarga; contagem: ContagemRegressiva }) {
  const expiraEm = recarga.expiraEm;
  if (expiraEm === null) return null;
  const totalSegundos = Math.max(1, (Date.parse(expiraEm) - Date.parse(recarga.criadoEm)) / 1_000);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1.5 text-[13px] text-texto-2">
        <Clock aria-hidden="true" size={14} />
        <span>
          Expira em{' '}
          <span
            role="timer"
            aria-live="off"
            aria-atomic="true"
            className="num font-medium text-texto"
          >
            {contagem.texto}
          </span>
        </span>
      </div>
      <BarraProgresso
        valor={Math.round((contagem.segundosRestantes / totalSegundos) * 100)}
        rotulo="Tempo restante do Pix"
        textoValor={`${contagem.texto} restantes`}
      />
    </div>
  );
}

/**
 * "Pague com Pix" (RF12 a RF14): QR Code, Copia e Cola com copiar, link de pagamento só com
 * `https://` (RNF04), contagem e, só quando a API diz que a recarga é simulável e o usuário
 * pode recarregar, "Simular pagamento recebido" (ADR-003). O Copia e Cola só aparece na tela.
 */
export function PagamentoPix({ recarga, pix, contagem }: PropsPagamentoPix) {
  const { podeNaApi } = usePermissao();
  const simulacao = useSimularPagamento(recarga.id);
  const valor = formatarDinheiro(recarga.valorCentavos);
  const linkPagamento = urlExternaSegura(pix.linkPagamento, { exigirHttps: true });
  const podeSimular = recarga.simulavel && podeNaApi('carteira:recarregar');

  return (
    <Cartao titulo="Pague com Pix">
      <div className="flex flex-wrap items-start gap-5">
        <ImagemQrCode base64={pix.qrCodeBase64} valor={valor} />
        <div className="flex min-w-[260px] flex-1 flex-col gap-4">
          <p className="text-texto-2">{TEXTO_INSTRUCAO_PIX}</p>
          <CaixaCodigo
            codigo={pix.copiaECola}
            rotulo="Pix Copia e Cola"
            rotuloCopiar="Copiar"
            compacto
          />
          {linkPagamento !== null && (
            <a
              href={linkPagamento}
              target="_blank"
              rel="noopener noreferrer"
              className={classesBotao({ variante: 'secundario' })}
            >
              <ExternalLink aria-hidden="true" size={15} />
              Abrir link de pagamento
            </a>
          )}
          <ContagemPix recarga={recarga} contagem={contagem} />
          {podeSimular && (
            <div className="flex flex-col gap-2 border-t border-dashed border-borda-forte pt-4">
              <Botao
                className="self-start"
                carregando={simulacao.simulando}
                disabled={simulacao.simulado}
                onClick={simulacao.simular}
              >
                Simular pagamento recebido
              </Botao>
              {simulacao.simulado && (
                <p className="text-[13px] text-texto-2">{TEXTO_PAGAMENTO_SIMULADO}</p>
              )}
              <AvisoErroApi erro={simulacao.erro} />
            </div>
          )}
        </div>
      </div>
    </Cartao>
  );
}
