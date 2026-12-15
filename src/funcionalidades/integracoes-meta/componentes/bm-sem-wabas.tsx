import { ExternalLink, MessagesSquare } from 'lucide-react';
import { Link } from 'react-router';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { classesBotao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { BotaoSincronizarBm } from './botao-sincronizar-bm';
import { nomeDaBm } from './cartao-bm';

/** Tela "Contas do WhatsApp" da BM no Meta Business Suite (ADR-013). */
export function urlContasWhatsapp(metaBmId: string): string {
  const url = new URL('https://business.facebook.com/latest/settings/whatsapp_account');
  url.searchParams.set('business_id', metaBmId);
  return url.toString();
}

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
              href={urlContasWhatsapp(bm.metaBmId)}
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
        <li>
          Confira se a BM aberta é {nome}. Se cair em outra tela, abra Configurações, Contas e
          Contas do WhatsApp.
        </li>
        <li>Clique em Adicionar e escolha criar uma nova conta do WhatsApp.</li>
        <li>
          Na etapa do telefone, escolha usar só um nome de exibição. A Meta dá um número +1 555
          gratuito, e você não precisa de um número seu agora. Se a opção não estiver disponível,
          ela pede um número que receba o código.
        </li>
        <li>Volte aqui e clique em Sincronizar. A conta aparece em cerca de um minuto.</li>
        <li>
          Se ela não aparecer, conecte de novo em{' '}
          <Link to="/integracoes/contas-meta" className="font-medium text-texto underline">
            Contas Meta
          </Link>
          . Na tela da Meta, edite as configurações e permita todas as contas do WhatsApp atuais e
          futuras.
        </li>
      </ol>
    </Cartao>
  );
}
