import type { ReactNode } from 'react';
import { Botao } from './botao';
import { Modal } from './modal';

export interface PropsConfirmacaoAcao {
  aberto: boolean;
  aoMudarAberto: (aberto: boolean) => void;
  titulo: ReactNode;
  descricao?: ReactNode;
  /** Resumo do que vai acontecer (por exemplo um ResumoValores). */
  children?: ReactNode;
  rotuloConfirmar: string;
  rotuloCancelar?: string;
  /** `perigo` para ação destrutiva; `destaque` para ação de dinheiro. */
  variante?: 'primario' | 'destaque' | 'perigo';
  /** Envio em andamento: bloqueia fechar e repetir. */
  carregando?: boolean;
  aoConfirmar: () => void;
}

/** Confirmação com resumo; obrigatória antes de qualquer ação que movimenta dinheiro. */
export function ConfirmacaoAcao({
  aberto,
  aoMudarAberto,
  titulo,
  descricao,
  children,
  rotuloConfirmar,
  rotuloCancelar = 'Cancelar',
  variante = 'primario',
  carregando = false,
  aoConfirmar,
}: PropsConfirmacaoAcao) {
  return (
    <Modal
      aberto={aberto}
      aoMudarAberto={aoMudarAberto}
      titulo={titulo}
      descricao={descricao}
      bloquearFechamento={carregando}
      rodape={
        <>
          <Botao
            disabled={carregando}
            onClick={() => {
              aoMudarAberto(false);
            }}
          >
            {rotuloCancelar}
          </Botao>
          <Botao
            variante={variante === 'perigo' ? 'perigoSolido' : variante}
            carregando={carregando}
            onClick={aoConfirmar}
          >
            {rotuloConfirmar}
          </Botao>
        </>
      }
    >
      {children}
    </Modal>
  );
}
