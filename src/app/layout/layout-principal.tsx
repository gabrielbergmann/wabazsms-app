import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Gaveta } from '@/compartilhado/ui/gaveta';
import { useEventosTempoReal } from '../tempo-real/use-eventos-tempo-real';
import { AvisoOrganizacaoBloqueada } from './aviso-organizacao-bloqueada';
import { AvisoSegundoFator } from './aviso-segundo-fator';
import { Cabecalho } from './cabecalho';
import { MenuLateral } from './menu-lateral';

/** Casca do app: menu lateral (gaveta até 900 px), cabeçalho fixo e a página. */
export function LayoutPrincipal() {
  const [menuAberto, definirMenuAberto] = useState(false);
  const { pathname } = useLocation();
  useEventosTempoReal();

  return (
    <div className="flex min-h-full">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-padrao bg-superficie px-3 py-2 shadow-pop focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Pular para o conteúdo
      </a>
      <aside
        aria-label="Navegação"
        className="fixed inset-y-0 left-0 z-40 flex w-(--largura-menu) flex-col border-r border-borda bg-fundo max-[901px]:hidden"
      >
        <MenuLateral />
      </aside>
      <Gaveta
        lado="esquerda"
        titulo="Menu"
        ocultarCabecalho
        aberto={menuAberto}
        aoMudarAberto={definirMenuAberto}
      >
        <MenuLateral
          aoNavegar={() => {
            definirMenuAberto(false);
          }}
        />
      </Gaveta>
      <div className="flex min-h-screen min-w-0 flex-1 flex-col min-[901px]:ml-(--largura-menu)">
        <Cabecalho
          aoAbrirMenu={() => {
            definirMenuAberto(true);
          }}
        />
        <main
          id="conteudo"
          key={pathname}
          className="mx-auto w-full max-w-(--largura-maxima-pagina) animate-entrar px-7 pt-7 pb-16 max-[901px]:px-4 max-[901px]:pt-5 max-[901px]:pb-14"
        >
          <AvisoOrganizacaoBloqueada />
          <AvisoSegundoFator />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
