import { Link } from 'react-router';
import type { Lancamento } from '@/compartilhado/api/gerado/modelos';

/** Página de origem do lançamento: o pedido ou a recarga (RF24); os demais não têm página. */
export function destinoDoLancamento(lancamento: Lancamento): string | null {
  const { tipo, id } = lancamento.referencia;
  if (tipo === 'PEDIDO') return `/pedidos/${id}`;
  if (tipo === 'RECARGA') return `/carteira/recargas/${id}`;
  return null;
}

/** Descrição do lançamento, com link para a origem quando ela tem página (RF24). */
export function DescricaoLancamento({ lancamento }: { lancamento: Lancamento }) {
  const destino = destinoDoLancamento(lancamento);
  if (destino === null) return <>{lancamento.descricao}</>;
  return (
    <Link
      to={destino}
      className="font-medium text-texto underline underline-offset-2 hover:text-destaque"
    >
      {lancamento.descricao}
    </Link>
  );
}
