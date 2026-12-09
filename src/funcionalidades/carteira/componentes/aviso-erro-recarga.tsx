import { Link } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { classesBotao } from '@/compartilhado/ui/botao';

/** Atalho de cada recusa de conta da recarga (RF11). */
const ATALHOS_IDENTIDADE: Record<string, { caminho: string; rotulo: string }> = {
  IDENTIDADE_EMAIL_NAO_CONFIRMADO: { caminho: '/confirmar-email', rotulo: 'Confirmar e-mail' },
  IDENTIDADE_CADASTRO_INCOMPLETO: { caminho: '/completar-cadastro', rotulo: 'Completar cadastro' },
};

/**
 * Erro do `POST /v1/recargas` (RF11): o `detail` da API com o rastreio copiável e, nas
 * recusas de conta, o atalho para resolver (confirmar e-mail ou completar o cadastro).
 */
export function AvisoErroRecarga({ erro }: { erro: unknown }) {
  if (erro === null || erro === undefined) return null;
  if (!(erro instanceof ErroApi)) return <Aviso tom="erro">{MENSAGEM_ERRO_INESPERADO}</Aviso>;
  const atalho = ATALHOS_IDENTIDADE[erro.codigo];
  return (
    <Aviso
      tom="erro"
      codigoRastreio={erro.rastreio}
      acao={
        atalho === undefined ? undefined : (
          <Link to={atalho.caminho} className={classesBotao({ tamanho: 'sm' })}>
            {atalho.rotulo}
          </Link>
        )
      }
    >
      {erro.detail}
    </Aviso>
  );
}
