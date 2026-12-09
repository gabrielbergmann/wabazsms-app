import { Plus, ReceiptText, ShoppingCart } from 'lucide-react';
import { Link } from 'react-router';
import type { Recarga } from '@/compartilhado/api/gerado/modelos';
import type { StatusRecarga } from '@/compartilhado/dominio/status-recarga';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { classesBotao } from '@/compartilhado/ui/botao';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

export const TEXTO_PIX_EXPIRADO = 'Este Pix expirou. Gere uma nova recarga.';
export const TEXTO_PIX_FALHOU =
  'Não foi possível gerar ou concluir este Pix. Gere uma nova recarga.';
export const TEXTO_PIX_EM_ANALISE =
  'O pagamento está em análise pela nossa equipe. O saldo entra assim que a análise terminar.';

export function textoRecargaConfirmada(valorCentavos: number): string {
  return `Recarga confirmada. ${formatarDinheiro(valorCentavos)} entrou no seu saldo.`;
}

const classeAcao = classesBotao({ tamanho: 'sm' });

function NovaRecarga() {
  const { podeNaApi } = usePermissao();
  if (!podeNaApi('carteira:recarregar')) return null;
  return (
    <Link to="/carteira/recarga" className={classeAcao}>
      <Plus aria-hidden="true" size={15} />
      Nova recarga
    </Link>
  );
}

export interface PropsSituacaoRecarga {
  recarga: Recarga;
  /** Status exibido: `EXPIRADA` também quando o relógio passou do prazo (ADR-004). */
  status: StatusRecarga;
}

/** Aviso do estado final da recarga (RF15 a RF17); nada enquanto o Pix está pendente. */
export function SituacaoRecarga({ recarga, status }: PropsSituacaoRecarga) {
  const { podeNaApi } = usePermissao();
  switch (status) {
    case 'PENDENTE':
      return null;
    case 'CONFIRMADA':
      return (
        <Aviso
          tom="sucesso"
          titulo={textoRecargaConfirmada(recarga.valorCentavos)}
          acao={
            <div className="flex flex-wrap gap-2">
              <Link to="/carteira/extrato" className={classeAcao}>
                <ReceiptText aria-hidden="true" size={15} />
                Ver extrato
              </Link>
              {podeNaApi('pedidos:criar') && (
                <Link to="/pedidos/novo" className={classeAcao}>
                  <ShoppingCart aria-hidden="true" size={15} />
                  Comprar número
                </Link>
              )}
            </div>
          }
        >
          {recarga.confirmadaEm !== null &&
            `Confirmada em ${formatarDataHora(recarga.confirmadaEm)}`}
        </Aviso>
      );
    case 'EXPIRADA':
      return (
        <Aviso tom="alerta" acao={<NovaRecarga />}>
          {TEXTO_PIX_EXPIRADO}
        </Aviso>
      );
    case 'FALHOU':
      return (
        <Aviso tom="erro" acao={<NovaRecarga />}>
          {TEXTO_PIX_FALHOU}
        </Aviso>
      );
    case 'EM_ANALISE':
      return <Aviso tom="info">{TEXTO_PIX_EM_ANALISE}</Aviso>;
  }
}
