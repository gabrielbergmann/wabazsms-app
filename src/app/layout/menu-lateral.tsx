import { Link, useLocation } from 'react-router';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { cn } from '@/compartilhado/utilitarios/cn';
import { caminhoItemAtivo, SECOES_MENU } from './itens-menu';
import { MenuUsuario } from './menu-usuario';
import { SeletorOrganizacao } from './seletor-organizacao';

export interface PropsMenuLateral {
  /** Chamado ao escolher um item (fecha a gaveta no celular). */
  aoNavegar?: () => void;
}

/** `.sidebar`: seletor de organização, seções do menu por perfil e menu do usuário. */
export function MenuLateral({ aoNavegar }: PropsMenuLateral) {
  const { pode } = usePermissao();
  const { pathname } = useLocation();
  const secoes = SECOES_MENU.map((secao) => ({
    ...secao,
    itens: secao.itens.filter((item) => pode(item.permissao)),
  })).filter((secao) => secao.itens.length > 0);
  const ativo = caminhoItemAtivo(
    pathname,
    secoes.flatMap((secao) => secao.itens.map((item) => item.para)),
  );

  return (
    <div className="flex h-full flex-col">
      <div className="px-3 pt-3 pb-2">
        <SeletorOrganizacao />
      </div>
      <nav aria-label="Menu principal" className="flex-1 overflow-y-auto px-3 pt-1 pb-3">
        {secoes.map((secao) => (
          <div key={secao.rotulo}>
            <p
              id={`menu-${secao.rotulo}`}
              className="px-2 pt-3.5 pb-1 text-[11px] font-medium tracking-[0.02em] text-texto-3"
            >
              {secao.rotulo}
            </p>
            <ul aria-labelledby={`menu-${secao.rotulo}`} className="m-0 list-none p-0">
              {secao.itens.map((item) => {
                const atual = item.para === ativo;
                return (
                  <li key={item.para}>
                    <Link
                      to={item.para}
                      aria-current={atual ? 'page' : undefined}
                      onClick={aoNavegar}
                      className={cn(
                        'mb-px flex items-center gap-2.5 rounded-pequeno px-2 py-1.5 text-[13.5px] font-[450] text-texto-2 hover:bg-superficie-3 hover:text-texto [&_svg]:text-texto-3',
                        atual && 'bg-superficie-3 font-[550] text-texto [&_svg]:text-texto',
                      )}
                    >
                      <item.icone aria-hidden="true" size={16} />
                      {item.rotulo}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-borda px-3 py-2.5">
        <MenuUsuario aoNavegar={aoNavegar} />
      </div>
    </div>
  );
}
