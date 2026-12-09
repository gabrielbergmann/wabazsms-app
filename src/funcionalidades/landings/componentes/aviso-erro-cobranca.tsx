import { ErroApi } from '@/compartilhado/api/erro-api';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { AtalhoRecarga } from '@/compartilhado/ui/atalho-recarga';
import { Aviso } from '@/compartilhado/ui/aviso';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

/**
 * Recusa de publicar ou renovar (RF28, RF30): o `detail` com o rastreio; no saldo
 * insuficiente, quanto falta e o atalho de recarga (ou o pedido a quem pode recarregar).
 */
export function AvisoErroCobranca({ erro }: { erro: unknown }) {
  if (erro === null || erro === undefined) return null;
  if (!(erro instanceof ErroApi)) return <Aviso tom="erro">{MENSAGEM_ERRO_INESPERADO}</Aviso>;
  const saldoInsuficiente = erro.codigo === 'CARTEIRA_SALDO_INSUFICIENTE';
  return (
    <Aviso
      tom="erro"
      codigoRastreio={erro.rastreio}
      acao={saldoInsuficiente ? <AtalhoRecarga /> : undefined}
    >
      {erro.detail}
      {saldoInsuficiente && erro.faltaCentavos !== undefined && (
        <span className="mt-1 block font-medium">
          Faltam <span className="num">{formatarDinheiro(erro.faltaCentavos)}</span>
        </span>
      )}
    </Aviso>
  );
}
