import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { classesBotao } from '@/compartilhado/ui/botao';

export const TEXTO_PEDIR_RECARGA = 'Peça a um Admin ou ao Financeiro para recarregar.';

/** Saída do saldo insuficiente (RF06, RF10): recarregar, ou pedir a quem pode. */
export function AtalhoRecarga() {
  const { podeNaApi } = usePermissao();
  if (!podeNaApi('carteira:recarregar')) {
    return <p className="text-[13px] text-texto-2">{TEXTO_PEDIR_RECARGA}</p>;
  }
  return (
    <Link to="/carteira/recarga" className={classesBotao({ tamanho: 'sm' })}>
      <Plus aria-hidden="true" size={15} />
      Adicionar saldo
    </Link>
  );
}
