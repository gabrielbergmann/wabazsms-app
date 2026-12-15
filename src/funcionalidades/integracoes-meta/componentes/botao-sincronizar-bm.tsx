import { RefreshCw } from 'lucide-react';
import { Botao } from '@/compartilhado/ui/botao';
import type { SincronizacaoBm } from '../hooks/use-sincronizar-bm';

export interface PropsBotaoSincronizarBm {
  nome: string;
  sincronizacao: SincronizacaoBm;
  aoPedir?: () => void;
  tamanho?: 'sm';
}

/** "Sincronizar" de uma BM (RF11), no cartão, no detalhe e em "Adicionar WABA". */
export function BotaoSincronizarBm({
  nome,
  sincronizacao,
  aoPedir,
  tamanho,
}: PropsBotaoSincronizarBm) {
  return (
    <Botao
      {...(tamanho === undefined ? {} : { tamanho })}
      icone={<RefreshCw aria-hidden="true" size={14} />}
      carregando={sincronizacao.carregando}
      disabled={sincronizacao.aguardando}
      aria-label={`Sincronizar ${nome}`}
      onClick={() => {
        sincronizacao.sincronizar(aoPedir);
      }}
    >
      Sincronizar
    </Botao>
  );
}
