import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { organizacaoExigeSegundoFator } from '@/compartilhado/dominio/organizacao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { caminhoSegundoFatorObrigatorio } from '../guardas/guardas';

/**
 * RF43 da spec 002: o Admin sem 2FA vê o aviso em todo o layout principal. "Agora não"
 * esconde até a página ser recarregada (estado do layout, nada guardado no navegador).
 */
export function AvisoSegundoFator() {
  const sessao = useSessao();
  const { pathname } = useLocation();
  const [dispensado, definirDispensado] = useState(false);
  if (dispensado || !organizacaoExigeSegundoFator(sessao) || pathname.startsWith('/conta')) {
    return null;
  }
  return (
    <Aviso
      tom="alerta"
      className="mb-5"
      acao={
        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            to={caminhoSegundoFatorObrigatorio(pathname)}
            className={classesBotao({ tamanho: 'sm', variante: 'primario' })}
          >
            Ativar agora
          </Link>
          <Botao
            tamanho="sm"
            variante="fantasma"
            onClick={() => {
              definirDispensado(true);
            }}
          >
            Agora não
          </Botao>
        </div>
      }
    >
      Ative a verificação em duas etapas para gerenciar equipe, Meta e integrações.
    </Aviso>
  );
}
