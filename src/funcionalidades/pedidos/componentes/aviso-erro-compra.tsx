import { Link } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { classesBotao } from '@/compartilhado/ui/botao';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { juntarStatus, STATUS_EM_ANDAMENTO } from '@/compartilhado/dominio/status-pedido';
import { AtalhoRecarga } from '@/compartilhado/ui/atalho-recarga';

const CAMINHO_EM_ANDAMENTO = `/pedidos?status=${juntarStatus(STATUS_EM_ANDAMENTO)}`;

/** Atalho de cada recusa da compra (RF10). */
const ATALHOS_IDENTIDADE: Record<string, { caminho: string; rotulo: string }> = {
  IDENTIDADE_EMAIL_NAO_CONFIRMADO: { caminho: '/confirmar-email', rotulo: 'Confirmar e-mail' },
  IDENTIDADE_CADASTRO_INCOMPLETO: { caminho: '/completar-cadastro', rotulo: 'Completar cadastro' },
};

function linkAtalho(caminho: string, rotulo: string) {
  return (
    <Link to={caminho} className={classesBotao({ tamanho: 'sm' })}>
      {rotulo}
    </Link>
  );
}

/**
 * Erro do `POST /v1/pedidos` (RF10): o `detail` da API com o rastreio copiável e, conforme o
 * código, quanto falta e como recarregar, o atalho para os pedidos em andamento ou para
 * resolver a conta.
 */
export function AvisoErroCompra({ erro }: { erro: unknown }) {
  if (erro === null || erro === undefined) return null;
  if (!(erro instanceof ErroApi)) return <Aviso tom="erro">{MENSAGEM_ERRO_INESPERADO}</Aviso>;

  const identidade = ATALHOS_IDENTIDADE[erro.codigo];
  const saldoInsuficiente = erro.codigo === 'CARTEIRA_SALDO_INSUFICIENTE';
  const acao = saldoInsuficiente ? (
    <AtalhoRecarga />
  ) : erro.codigo === 'PEDIDO_LIMITE_EM_ANDAMENTO' ? (
    linkAtalho(CAMINHO_EM_ANDAMENTO, 'Ver pedidos em andamento')
  ) : identidade !== undefined ? (
    linkAtalho(identidade.caminho, identidade.rotulo)
  ) : undefined;

  return (
    <Aviso tom="erro" codigoRastreio={erro.rastreio} acao={acao}>
      {erro.detail}
      {saldoInsuficiente && erro.faltaCentavos !== undefined && (
        <span className="mt-1 block font-medium">
          Faltam <span className="num">{formatarDinheiro(erro.faltaCentavos)}</span>
        </span>
      )}
    </Aviso>
  );
}
