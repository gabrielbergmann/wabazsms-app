import type { ReactNode } from 'react';
import {
  useDesativarMembro,
  useReativarMembro,
  useRemoverMembro,
} from '@/compartilhado/api/gerado/hooks/membros/membros';
import type { Membro } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { exibirToast } from '@/compartilhado/ui/toast';
import { estadoMudou } from '../dominio/erros-equipe';
import { useAtualizarEquipe } from '../hooks/use-atualizar-equipe';

export type AcaoMembro = 'desativar' | 'reativar' | 'remover';

export const AVISO_SESSOES_ENCERRADAS = 'As sessões abertas dessa pessoa serão encerradas na hora.';
export const MENSAGEM_MEMBRO_REMOVIDO = 'Usuário removido da organização.';

interface TextosAcao {
  titulo: string;
  descricao: (membro: Membro) => ReactNode;
  rotuloConfirmar: string;
  variante: 'primario' | 'perigo';
  sucesso: string;
}

/** Textos de cada confirmação (protótipo e RF12, RF13). */
const TEXTOS: Record<AcaoMembro, TextosAcao> = {
  desativar: {
    titulo: 'Desativar acesso?',
    descricao: (membro) => (
      <>
        <b>{membro.nome}</b> não vai conseguir usar esta organização até ser reativado.{' '}
        {AVISO_SESSOES_ENCERRADAS}
      </>
    ),
    rotuloConfirmar: 'Desativar acesso',
    variante: 'perigo',
    sucesso: 'Acesso desativado.',
  },
  reativar: {
    titulo: 'Reativar acesso?',
    descricao: (membro) => (
      <>
        <b>{membro.nome}</b> volta a usar esta organização com o perfil que tinha.
      </>
    ),
    rotuloConfirmar: 'Reativar acesso',
    variante: 'primario',
    sucesso: 'Acesso reativado.',
  },
  remover: {
    titulo: 'Remover usuário?',
    descricao: (membro) => (
      <>
        <b>{membro.nome}</b> perderá imediatamente o acesso à organização.
      </>
    ),
    rotuloConfirmar: 'Remover',
    variante: 'perigo',
    sucesso: MENSAGEM_MEMBRO_REMOVIDO,
  },
};

export interface PedidoAcaoMembro {
  acao: AcaoMembro;
  membro: Membro;
}

export interface PropsDialogoAcaoMembro {
  aberto: boolean;
  /** Último pedido do menu (continua preenchido enquanto a confirmação fecha). */
  pedido: PedidoAcaoMembro | null;
  aoFechar: () => void;
}

/**
 * Desativar, reativar e remover (RF12 a RF14): o 422 do último Admin e outros erros ficam
 * na confirmação; estado que mudou por fora (404, 409) fecha, avisa e recarrega a lista.
 */
export function DialogoAcaoMembro({ aberto, pedido, aoFechar }: PropsDialogoAcaoMembro) {
  const atualizar = useAtualizarEquipe();
  const opcoes = { mutation: { meta: { erroTratadoNaTela: true } } };
  const desativar = useDesativarMembro(opcoes);
  const reativar = useReativarMembro(opcoes);
  const remover = useRemoverMembro(opcoes);
  const mutacoes = { desativar, reativar, remover };
  const mutacao = pedido === null ? null : mutacoes[pedido.acao];
  const textos = pedido === null ? null : TEXTOS[pedido.acao];

  function fechar() {
    desativar.reset();
    reativar.reset();
    remover.reset();
    aoFechar();
  }

  function confirmar() {
    if (pedido === null || mutacao === null || textos === null) return;
    const { membro } = pedido;
    mutacao.mutate(
      { id: membro.id },
      {
        onSuccess: () => {
          fechar();
          exibirToast({ tom: 'sucesso', titulo: textos.sucesso });
          void atualizar.membros(membro.voce);
        },
        onError: (erro) => {
          if (!estadoMudou(erro)) return;
          fechar();
          exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
          void atualizar.membros();
        },
      },
    );
  }

  return (
    <ConfirmacaoAcao
      aberto={aberto && pedido !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) fechar();
      }}
      titulo={textos?.titulo ?? ''}
      descricao={pedido === null || textos === null ? undefined : textos.descricao(pedido.membro)}
      rotuloConfirmar={textos?.rotuloConfirmar ?? ''}
      variante={textos?.variante ?? 'primario'}
      carregando={mutacao?.isPending ?? false}
      aoConfirmar={confirmar}
    >
      {mutacao?.isError === true ? <AvisoErroApi erro={mutacao.error} focar /> : undefined}
    </ConfirmacaoAcao>
  );
}
