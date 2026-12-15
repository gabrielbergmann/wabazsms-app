import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { classesBotao } from '@/compartilhado/ui/botao';

/** Tela "Contas do WhatsApp" da BM no Meta Business Suite (ADR-013). */
function urlContasWhatsapp(metaBmId: string): string {
  const url = new URL('https://business.facebook.com/latest/settings/whatsapp_account');
  url.searchParams.set('business_id', metaBmId);
  return url.toString();
}

export function LinkCriarWaba({ metaBmId }: { metaBmId: string }) {
  return (
    <a
      href={urlContasWhatsapp(metaBmId)}
      target="_blank"
      rel="noopener noreferrer"
      className={classesBotao({ variante: 'primario' })}
    >
      Criar conta na Meta
      <ExternalLink aria-hidden="true" size={14} />
    </a>
  );
}

export interface PropsPassosCriarWaba {
  nomeBm: string;
  /** Clique em "Contas Meta": a janela fecha, porque ela pode já estar nessa tela. */
  aoIrParaContas?: () => void;
}

/** Passos da criação, sem precisar de um número próprio (RF14b, ADR-013). */
export function PassosCriarWaba({ nomeBm, aoIrParaContas }: PropsPassosCriarWaba) {
  return (
    <ol
      aria-label="Como criar a conta do WhatsApp"
      className="list-decimal space-y-1.5 pl-5 text-texto-2"
    >
      <li>
        Confira se a BM aberta é {nomeBm}. Se cair em outra tela, abra Configurações, Contas e
        Contas do WhatsApp.
      </li>
      <li>Clique em Adicionar e escolha criar uma nova conta do WhatsApp.</li>
      <li>
        Na etapa do telefone, escolha usar só um nome de exibição. A Meta dá um número +1 555
        gratuito, e você não precisa de um número seu agora. Se a opção não estiver disponível, ela
        pede um número que receba o código.
      </li>
      <li>Volte aqui e clique em Sincronizar. A conta aparece em cerca de um minuto.</li>
      <li>
        Se ela não aparecer, conecte de novo em{' '}
        <Link
          to="/integracoes/contas-meta"
          className="font-medium text-texto underline"
          onClick={aoIrParaContas}
        >
          Contas Meta
        </Link>
        . Na tela da Meta, edite as configurações e permita todas as contas do WhatsApp atuais e
        futuras.
      </li>
    </ol>
  );
}
