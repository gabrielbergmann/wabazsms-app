import { ExternalLink, MessagesSquare } from 'lucide-react';
import { Link } from 'react-router';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { classesBotao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { BotaoSincronizarBm } from './botao-sincronizar-bm';
import { nomeDaBm } from './cartao-bm';

/** A Meta documenta só este endereço e o caminho no menu (ADR-013). */
export const URL_META_BUSINESS = 'https://business.facebook.com/';

/** BM sem WABA (RF14b): criar a conta na Meta e sincronizar, sem precisar comprar número. */
export function BmSemWabas({ bm, podeSincronizar }: { bm: BmMeta; podeSincronizar: boolean }) {
  const nome = nomeDaBm(bm);
  return (
    <Cartao>
      <EstadoVazio
        icone={<MessagesSquare size={18} />}
        titulo="Sem contas de WhatsApp nesta BM"
        descricao="Crie a conta do WhatsApp (WABA) na Meta. Depois, sincronize para ela aparecer aqui."
        acao={
          <>
            <a
              href={URL_META_BUSINESS}
              target="_blank"
              rel="noopener noreferrer"
              className={classesBotao({ variante: 'primario' })}
            >
              Criar conta na Meta
              <ExternalLink aria-hidden="true" size={14} />
            </a>
            {podeSincronizar && <BotaoSincronizarBm idBm={bm.id} nome={nome} />}
          </>
        }
      />
      <ol
        aria-label="Como criar a conta do WhatsApp"
        className="mx-auto max-w-xl list-decimal space-y-1.5 pb-6 pl-5 text-texto-2"
      >
        <li>Na Meta, escolha a BM {nome}.</li>
        <li>Abra Configurações, depois Contas e Contas do WhatsApp.</li>
        <li>Clique em Adicionar e escolha criar uma nova conta do WhatsApp.</li>
        <li>Volte aqui e clique em Sincronizar. A conta aparece em cerca de um minuto.</li>
        <li>
          Se ela não aparecer, conecte de novo em{' '}
          <Link to="/integracoes/contas-meta" className="font-medium text-texto underline">
            Contas Meta
          </Link>{' '}
          e marque a conta nova.
        </li>
      </ol>
    </Cartao>
  );
}
