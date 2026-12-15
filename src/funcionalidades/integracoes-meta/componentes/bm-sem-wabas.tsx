import { MessagesSquare } from 'lucide-react';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { useSincronizarBm } from '../hooks/use-sincronizar-bm';
import { BotaoSincronizarBm } from './botao-sincronizar-bm';
import { nomeDaBm } from './cartao-bm';
import { LinkCriarWaba, PassosCriarWaba } from './criar-waba-na-meta';

/** BM sem WABA (RF14b): criar a conta na Meta e sincronizar, sem precisar comprar número. */
export function BmSemWabas({ bm, podeSincronizar }: { bm: BmMeta; podeSincronizar: boolean }) {
  const nome = nomeDaBm(bm);
  const sincronizacao = useSincronizarBm(bm.id);
  return (
    <Cartao>
      <EstadoVazio
        icone={<MessagesSquare size={18} />}
        titulo="Sem contas de WhatsApp nesta BM"
        descricao="Crie a conta do WhatsApp (WABA) na Meta. Depois, sincronize para ela aparecer aqui."
        acao={
          <>
            <LinkCriarWaba metaBmId={bm.metaBmId} />
            {podeSincronizar && <BotaoSincronizarBm nome={nome} sincronizacao={sincronizacao} />}
          </>
        }
      />
      <div className="mx-auto max-w-xl pb-6">
        <PassosCriarWaba nomeBm={nome} />
      </div>
    </Cartao>
  );
}
