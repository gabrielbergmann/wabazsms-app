import { useQuery } from '@tanstack/react-query';
import { Menu, Plus, PlusCircle } from 'lucide-react';
import { Link } from 'react-router';
import { opcoesConsultaSaldo } from '@/compartilhado/api/contrato-provisorio';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { useTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { cn } from '@/compartilhado/utilitarios/cn';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { Notificacoes } from './notificacoes';

function ChipSaldo({ comLink }: { comLink: boolean }) {
  // O chip some com erro em vez de abrir toast: a carteira mostra o erro com detalhe.
  const saldo = useQuery({ ...opcoesConsultaSaldo(), meta: { erroTratadoNaTela: true } });
  const valor =
    saldo.data === undefined ? '—' : formatarDinheiro(saldo.data.saldoDisponivelCentavos);
  const conteudo = (
    <>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-destaque" />
      <span className="font-[450] text-texto-2 max-[601px]:sr-only">Saldo</span>{' '}
      <span className="num" aria-busy={saldo.isPending || undefined}>
        {valor}
      </span>
    </>
  );
  const classes =
    'flex items-center gap-2 rounded-full border border-borda bg-superficie py-[3px] pr-3 pl-2 text-[13px] font-[550]';
  if (!comLink) return <p className={classes}>{conteudo}</p>;
  return (
    <Link to="/carteira" title="Ver carteira" className={cn(classes, 'hover:border-borda-forte')}>
      {conteudo}
    </Link>
  );
}

export interface PropsCabecalho {
  aoAbrirMenu: () => void;
}

/** `.topbar`: trilha, saldo, atalhos por perfil e notificações (52 px, fixo). */
export function Cabecalho({ aoAbrirMenu }: PropsCabecalho) {
  const sessao = useSessao();
  const { pode } = usePermissao();
  const titulo = useTituloRota();
  const organizacao = sessao?.organizacaoAtiva ?? null;

  return (
    <header className="sticky top-0 z-20 flex h-(--altura-cabecalho) items-center gap-2.5 border-b border-borda bg-fundo-translucido px-7 backdrop-blur-[10px] max-[901px]:px-4">
      <Botao
        variante="fantasma"
        tamanho="icone"
        className="min-[901px]:hidden"
        aria-label="Abrir menu"
        onClick={aoAbrirMenu}
      >
        <Menu aria-hidden="true" size={16} />
      </Botao>
      <nav
        aria-label="Trilha"
        className="flex min-w-0 items-center gap-1.5 text-[13px] text-texto-3"
      >
        {organizacao !== null && (
          <>
            <span className="truncate max-[601px]:hidden">{organizacao.nome}</span>
            <span aria-hidden="true" className="max-[601px]:hidden">
              /
            </span>
          </>
        )}
        <b aria-current="page" className="truncate font-[550] text-texto">
          {titulo}
        </b>
      </nav>
      <div className="flex-1" />
      {organizacao !== null && <ChipSaldo comLink={pode('carteira')} />}
      {organizacao !== null && pode('carteira') && (
        <Link
          to="/carteira/recarga"
          className={cn(classesBotao({ tamanho: 'sm' }), 'max-[601px]:hidden')}
        >
          <Plus aria-hidden="true" size={15} />
          Adicionar saldo
        </Link>
      )}
      <Notificacoes />
      {organizacao !== null && pode('comprarNumero') && (
        <Link
          to="/pedidos/novo"
          className={cn(
            classesBotao({ variante: 'primario', tamanho: 'sm' }),
            'max-[901px]:hidden',
          )}
        >
          <PlusCircle aria-hidden="true" size={15} />
          Comprar número
        </Link>
      )}
    </header>
  );
}
