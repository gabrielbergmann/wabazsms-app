import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import type { CarteiraResumoTermos } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Caixa } from '@/compartilhado/ui/caixa';
import { Cartao } from '@/compartilhado/ui/cartao';
import { urlExternaSegura } from '@/compartilhado/utilitarios/caminho-seguro';

export const TEXTO_SALDO_SEM_DEVOLUCAO = 'O saldo não expira e não é devolvido em dinheiro.';
export const TEXTO_ACEITE_TERMOS = 'Li e aceito os Termos de Uso';

export interface PropsPassoTermos {
  termos: CarteiraResumoTermos;
  aceitando: boolean;
  /** Recusa do aceite ou da recarga por causa dos Termos (RF07). */
  erro: unknown;
  aoAceitar: (versao: string) => void;
}

/**
 * Passo "Termos de Uso" da recarga (RF05 a RF07, ADR-002): link para o texto da versão atual
 * em nova aba (RNF04), o resumo da regra e o aceite obrigatório. A caixa vale para a versão
 * marcada: quando a API troca a versão, ela volta desmarcada.
 */
export function PassoTermos({ termos, aceitando, erro, aoAceitar }: PropsPassoTermos) {
  const [versaoMarcada, definirVersaoMarcada] = useState<string | null>(null);
  const marcado = versaoMarcada === termos.versaoAtual;
  const url = urlExternaSegura(termos.url);
  const textoLink = `Ler os Termos de Uso (versão ${termos.versaoAtual})`;

  return (
    <Cartao titulo="Termos de Uso">
      <div className="flex flex-col gap-4">
        <AvisoErroApi erro={erro} />
        <p className="text-texto-2">
          Antes da primeira recarga, leia e aceite os Termos de Uso da carteira.
        </p>
        {url === null ? (
          <p className="font-medium">{textoLink}</p>
        ) : (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 self-start font-medium underline underline-offset-2 hover:text-destaque"
          >
            {textoLink}
            <ExternalLink aria-hidden="true" size={14} />
            <span className="sr-only">(abre em nova aba)</span>
          </a>
        )}
        <p>{TEXTO_SALDO_SEM_DEVOLUCAO}</p>
        <Caixa
          marcado={marcado}
          aoMudar={(valor) => {
            definirVersaoMarcada(valor ? termos.versaoAtual : null);
          }}
          rotulo={TEXTO_ACEITE_TERMOS}
        />
        <Botao
          variante="primario"
          className="self-start"
          disabled={!marcado}
          carregando={aceitando}
          onClick={() => {
            aoAceitar(termos.versaoAtual);
          }}
        >
          Aceitar e continuar
        </Botao>
      </div>
    </Cartao>
  );
}
