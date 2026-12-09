import type { PedidoDetalhe } from '@/compartilhado/api/gerado/modelos';
import type { TomAviso } from '@/compartilhado/ui/aviso';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

export interface AvisoSituacao {
  tom: TomAviso;
  texto: string;
}

/** Textos de desfecho do pedido (RF16). */
export const TEXTOS_SITUACAO = {
  semNumero: 'Nenhum número disponível agora. O valor voltou para o seu saldo.',
  canceladoCliente: 'Pedido cancelado. O valor voltou para o seu saldo.',
  expirado: 'O código não chegou dentro da janela. O valor voltou para o seu saldo.',
  concluido: 'Pedido concluído.',
} as const;

/** RF17: o código some do banco 30 dias após o recebimento (RF-PED-13). */
export const TEXTO_CODIGO_APAGADO =
  'O código foi apagado 30 dias após o recebimento, como manda a política de retenção.';

/** Avisos de situação do detalhe: desfecho (cancelado, expirado, concluído) e estorno. */
export function avisosDaSituacao(pedido: PedidoDetalhe): AvisoSituacao[] {
  const avisos: AvisoSituacao[] = [];
  if (pedido.status === 'CANCELADO') {
    avisos.push(
      pedido.motivoCancelamento === 'SEM_NUMERO_DISPONIVEL'
        ? { tom: 'alerta', texto: TEXTOS_SITUACAO.semNumero }
        : { tom: 'info', texto: TEXTOS_SITUACAO.canceladoCliente },
    );
  }
  if (pedido.status === 'EXPIRADO') avisos.push({ tom: 'alerta', texto: TEXTOS_SITUACAO.expirado });
  if (pedido.status === 'CONCLUIDO') {
    avisos.push({ tom: 'sucesso', texto: TEXTOS_SITUACAO.concluido });
  }
  if (pedido.estorno !== null) {
    avisos.push({
      tom: 'info',
      texto: `Estornado: ${formatarDinheiro(pedido.estorno.valorCentavos)} em ${formatarDataHora(pedido.estorno.estornadoEm)}`,
    });
  }
  return avisos;
}

/** Janela aberta conta só enquanto o pedido pode receber código (RF13). */
export function janelaAtiva(pedido: PedidoDetalhe): boolean {
  return (
    pedido.status === 'CRIADO' ||
    pedido.status === 'AGUARDANDO_CODIGO' ||
    pedido.status === 'CODIGO_RECEBIDO'
  );
}

/** Ainda esperando número ou código (mostra "Aguardando…" nas caixas). */
export function esperandoProvedor(pedido: PedidoDetalhe): boolean {
  return pedido.status === 'CRIADO' || pedido.status === 'AGUARDANDO_CODIGO';
}
