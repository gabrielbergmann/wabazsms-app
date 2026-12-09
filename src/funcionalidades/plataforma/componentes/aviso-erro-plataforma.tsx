import { Link, useLocation } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  caminhoSegundoFatorObrigatorio,
  CODIGOS_SEGUNDO_FATOR_OBRIGATORIO,
  ROTULO_ATIVAR_SEGUNDO_FATOR,
} from '@/compartilhado/dominio/dois-fatores';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';

/**
 * Erro de leitura da plataforma (RF03): 2FA obrigatória mostra o `detail` com "Ativar
 * verificação em duas etapas"; os demais (`PLATAFORMA_ACESSO_NEGADO`,
 * `PLATAFORMA_SOMENTE_LEITURA`...) mostram o `detail` com o código de rastreio.
 */
export function AvisoErroPlataforma({ erro }: { erro: unknown }) {
  const { pathname, search } = useLocation();
  if (erro instanceof ErroApi && CODIGOS_SEGUNDO_FATOR_OBRIGATORIO.includes(erro.codigo)) {
    return (
      <Aviso
        tom="erro"
        codigoRastreio={erro.rastreio}
        acao={
          <Link
            to={caminhoSegundoFatorObrigatorio(`${pathname}${search}`)}
            className={classesBotao({ tamanho: 'sm', variante: 'primario' })}
          >
            {ROTULO_ATIVAR_SEGUNDO_FATOR}
          </Link>
        }
      >
        {erro.detail}
      </Aviso>
    );
  }
  return <AvisoErroApi erro={erro} />;
}
