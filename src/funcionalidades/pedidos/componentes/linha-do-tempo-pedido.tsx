import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import { eventoDeFalha, tipoEventoPedido } from '@/compartilhado/dominio/tipo-evento-pedido';
import { Cartao } from '@/compartilhado/ui/cartao';
import { LinhaDoTempo, type ItemLinhaDoTempo } from '@/compartilhado/ui/linha-do-tempo';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { esperandoProvedor } from '../dominio/situacao-pedido';

/** Linha do tempo na ordem da API, com rótulo em português e horário de São Paulo (RF14). */
export function LinhaDoTempoPedido({ pedido }: { pedido: PedidoDetalhe }) {
  const ultimo = pedido.linhaDoTempo.length - 1;
  const itens: ItemLinhaDoTempo[] = pedido.linhaDoTempo.map((evento, indice) => ({
    id: `${evento.tipo}-${evento.ocorridoEm}-${indice}`,
    titulo: tipoEventoPedido[evento.tipo],
    descricao: evento.descricao,
    horario: formatarDataHora(evento.ocorridoEm),
    estado: eventoDeFalha(evento.tipo)
      ? 'falha'
      : indice === ultimo && esperandoProvedor(pedido)
        ? 'atual'
        : 'concluida',
  }));
  return (
    <Cartao titulo="Linha do tempo">
      <LinhaDoTempo itens={itens} rotulo="Andamento do pedido" />
    </Cartao>
  );
}
