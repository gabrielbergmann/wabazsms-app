import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import { nivel } from '@/compartilhado/dominio/nivel';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor, type ItemChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

const ROTULO_ORIGEM = { APP: 'App', API: 'API' } as const satisfies Record<
  PedidoDetalhe['origem'],
  string
>;

/** "Dados do pedido" (RF12): nível, preço, quem criou, origem e datas. */
export function DadosPedido({ pedido }: { pedido: PedidoDetalhe }) {
  const itens: ItemChaveValor[] = [
    { chave: 'Nível', valor: nivel[pedido.nivel].rotulo },
    {
      chave: 'Preço',
      valor: <span className="num">{formatarDinheiro(pedido.precoCentavos)}</span>,
    },
    { chave: 'Criado por', valor: pedido.criadoPor.nome },
    { chave: 'Origem', valor: ROTULO_ORIGEM[pedido.origem] },
    { chave: 'Criado em', valor: formatarDataHora(pedido.criadoEm) },
    {
      chave: 'Finalizado em',
      valor: pedido.finalizadoEm === null ? '—' : formatarDataHora(pedido.finalizadoEm),
    },
  ];
  if (pedido.ativacaoWaba !== null) {
    itens.push({ chave: 'Ativar na WABA', valor: pedido.ativacaoWaba.nomeExibicao });
  }
  return (
    <Cartao titulo="Dados do pedido">
      <ListaChaveValor itens={itens} />
    </Cartao>
  );
}
