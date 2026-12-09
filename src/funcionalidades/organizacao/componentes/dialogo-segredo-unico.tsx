import type { ReactNode } from 'react';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { CaixaCodigo } from '@/compartilhado/ui/caixa-codigo';
import { Modal } from '@/compartilhado/ui/modal';

export const ROTULO_JA_COPIEI = 'Já copiei';
export const AVISO_SEGREDO_PERDIDO =
  'Se fechar sem copiar, não há como ver de novo: será preciso gerar outro.';

export interface PropsDialogoSegredoUnico {
  /** Valor exibido uma única vez; `null` ou vazio fecha o diálogo. */
  segredo: string | null | undefined;
  titulo: string;
  descricao?: ReactNode;
  /** Rótulo da caixa com o valor, por exemplo "Chave de API". */
  rotulo: string;
  rotuloCopiar: string;
  /** Aviso de cópia (o `aviso` devolvido pela API, quando houver). */
  aviso: ReactNode;
  /**
   * "Já copiei", Esc ou fechar: quem chama zera a mutação (`reset()`) e só então invalida a
   * lista (ADR-005 da spec 005). O valor nunca vai para o cache, a URL ou o armazenamento.
   */
  aoFechar: () => void;
}

/** Chave de API ou segredo de webhook mostrado uma única vez (RF22, RF23, RF28, RF33). */
export function DialogoSegredoUnico({
  segredo,
  titulo,
  descricao,
  rotulo,
  rotuloCopiar,
  aviso,
  aoFechar,
}: PropsDialogoSegredoUnico) {
  const aberto = segredo !== null && segredo !== undefined && segredo !== '';
  return (
    <Modal
      aberto={aberto}
      aoMudarAberto={(proximo) => {
        if (!proximo) aoFechar();
      }}
      titulo={titulo}
      descricao={descricao}
      rodape={
        <Botao variante="primario" onClick={aoFechar}>
          {ROTULO_JA_COPIEI}
        </Botao>
      }
    >
      {aberto && (
        <div className="flex flex-col gap-4">
          <CaixaCodigo codigo={segredo} rotulo={rotulo} rotuloCopiar={rotuloCopiar} compacto />
          <Aviso tom="alerta">
            {aviso} {AVISO_SEGREDO_PERDIDO}
          </Aviso>
        </div>
      )}
    </Modal>
  );
}
