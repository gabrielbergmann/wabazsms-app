import type { ReactNode } from 'react';
import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { CaixaCodigo } from '@/compartilhado/ui/caixa-codigo';
import { Cartao } from '@/compartilhado/ui/cartao';
import { formatarTelefone } from '@/compartilhado/utilitarios/telefone';
import {
  avisosDaSituacao,
  esperandoProvedor,
  janelaAtiva,
  TEXTO_CODIGO_APAGADO,
} from '../dominio/situacao-pedido';
import { JanelaPedido } from './janela-pedido';

export interface PropsCartaoAcompanhamento {
  pedido: PedidoDetalhe;
  /** Botões de ação (cancelar, novo SMS); ausentes sem `pedidos:criar` (RF22). */
  acoes?: ReactNode;
}

/**
 * Cartão principal do detalhe (RF12, RF13, RF16, RF17): número e código copiáveis, janela,
 * tentativa e avisos de desfecho. As caixas existem enquanto o pedido espera, para o leitor
 * de tela anunciar o número e o código quando chegam (RNF02).
 */
export function CartaoAcompanhamento({ pedido, acoes }: PropsCartaoAcompanhamento) {
  const esperando = esperandoProvedor(pedido);
  const mostraNumero = pedido.numeroTelefone !== null || esperando;
  const mostraCodigo = pedido.codigoRecebido !== null || esperando;
  return (
    <Cartao
      titulo="Acompanhamento"
      subtitulo={`Tentativa ${pedido.tentativaAtual} de ${pedido.tentativasMaximas}`}
    >
      <div className="flex flex-col gap-4">
        {avisosDaSituacao(pedido).map((aviso) => (
          <Aviso key={aviso.texto} tom={aviso.tom}>
            {aviso.texto}
          </Aviso>
        ))}
        {mostraNumero && (
          <CaixaCodigo
            rotulo="Número"
            codigo={pedido.numeroTelefone === null ? null : formatarTelefone(pedido.numeroTelefone)}
            textoAguardando="Aguardando o número…"
            rotuloCopiar="Copiar número"
            {...(pedido.numeroTelefone !== null && { textoCopiar: pedido.numeroTelefone })}
          />
        )}
        {pedido.codigoApagado ? (
          <Aviso tom="info">{TEXTO_CODIGO_APAGADO}</Aviso>
        ) : (
          mostraCodigo && (
            <CaixaCodigo
              rotulo="Código recebido"
              codigo={pedido.codigoRecebido}
              textoAguardando="Aguardando o código…"
            />
          )
        )}
        {janelaAtiva(pedido) && (
          <JanelaPedido criadoEm={pedido.criadoEm} janelaExpiraEm={pedido.janelaExpiraEm} />
        )}
        {acoes}
      </div>
    </Cartao>
  );
}
