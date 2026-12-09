import { MessageSquareText, XCircle } from 'lucide-react';
import { useId } from 'react';
import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import { useContagemRegressiva } from '@/compartilhado/hooks/use-contagem-regressiva';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { useAcoesPedido } from '../hooks/use-acoes-pedido';

export interface PropsAcoesPedido {
  pedido: PedidoDetalhe;
}

/**
 * "Pedir novo SMS" e "Cancelar pedido" (RF18 a RF21). O cancelamento habilita sozinho quando o
 * relógio local passa de `cancelavelApos` (ADR-005); a API continua decidindo (RF20).
 */
export function AcoesPedido({ pedido }: PropsAcoesPedido) {
  const idDica = useId();
  const acoes = useAcoesPedido(pedido.id);
  const liberacao = useContagemRegressiva(pedido.cancelavelApos);
  const mostraCancelar = pedido.status === 'AGUARDANDO_CODIGO';
  const podeCancelar = mostraCancelar && pedido.cancelavelApos !== null && liberacao.terminou;
  const dicaCancelar =
    pedido.cancelavelApos === null
      ? 'O cancelamento ainda não está disponível.'
      : `Cancelamento disponível em ${liberacao.texto}`;

  if (!mostraCancelar && !pedido.podeSolicitarNovoSms && acoes.erroAcao === null) return null;

  return (
    <div className="flex flex-col gap-3">
      {acoes.erroAcao !== null && <AvisoErroApi erro={acoes.erroAcao} />}
      <div className="flex flex-wrap items-center gap-2.5">
        {pedido.podeSolicitarNovoSms && (
          <Botao
            icone={<MessageSquareText aria-hidden="true" size={15} />}
            carregando={acoes.pedindoNovoSms}
            onClick={acoes.pedirNovoSms}
          >
            Pedir novo SMS
          </Botao>
        )}
        {mostraCancelar && (
          <Botao
            variante="perigo"
            icone={<XCircle aria-hidden="true" size={15} />}
            disabled={!podeCancelar}
            aria-describedby={podeCancelar ? undefined : idDica}
            onClick={acoes.abrirCancelamento}
          >
            Cancelar pedido
          </Botao>
        )}
        {mostraCancelar && !podeCancelar && (
          <p id={idDica} className="num text-[12.5px] text-texto-2">
            {dicaCancelar}
          </p>
        )}
      </div>
      <ConfirmacaoAcao
        aberto={acoes.confirmandoCancelamento}
        aoMudarAberto={(aberto) => {
          if (!aberto) acoes.fecharCancelamento();
        }}
        titulo="Cancelar pedido?"
        descricao={`O valor de ${formatarDinheiro(pedido.precoCentavos)} volta inteiro para o seu saldo.`}
        rotuloCancelar="Voltar"
        rotuloConfirmar={acoes.erroCancelamento === null ? 'Cancelar pedido' : 'Tentar de novo'}
        variante="perigo"
        carregando={acoes.cancelando}
        aoConfirmar={acoes.confirmarCancelamento}
      >
        <AvisoErroApi erro={acoes.erroCancelamento} />
      </ConfirmacaoAcao>
    </div>
  );
}
