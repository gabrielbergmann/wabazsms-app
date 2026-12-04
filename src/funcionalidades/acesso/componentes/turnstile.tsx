import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { configuracao } from '@/compartilhado/configuracao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { carregarTurnstile, type AcaoTurnstile } from '../turnstile/carregar-script';

/** Controle exposto ao formulário: depois de cada resposta da API, pede token novo (RF07). */
export interface ControleTurnstile {
  reiniciar: () => void;
}

export interface PropsTurnstile {
  acao: AcaoTurnstile;
  /** Token novo, ou `null` quando venceu, deu erro ou foi reiniciado. */
  aoMudarToken: (token: string | null) => void;
  ref?: Ref<ControleTurnstile>;
}

export const MENSAGEM_FALHA_TURNSTILE =
  'Não foi possível carregar a verificação de segurança. Confira sua conexão ou bloqueadores de conteúdo e tente de novo.';

/** Desafio Cloudflare Turnstile com renderização explícita (RF06 a RF08, ADR-002). */
export function Turnstile({ acao, aoMudarToken, ref }: PropsTurnstile) {
  const conteiner = useRef<HTMLDivElement>(null);
  const idWidget = useRef<string | null>(null);
  const [falhou, definirFalhou] = useState(false);
  const [tentativa, definirTentativa] = useState(0);
  // O widget guarda os callbacks do primeiro render: lê sempre a função mais recente.
  const aoMudarTokenAtual = useRef(aoMudarToken);
  useEffect(() => {
    aoMudarTokenAtual.current = aoMudarToken;
  });
  function avisarToken(token: string | null) {
    aoMudarTokenAtual.current(token);
  }

  useEffect(() => {
    let cancelado = false;
    carregarTurnstile().then(
      (api) => {
        const elemento = conteiner.current;
        if (cancelado || elemento === null) return;
        idWidget.current =
          api.render(elemento, {
            sitekey: configuracao.chaveSiteTurnstile,
            action: acao,
            language: 'pt-BR',
            theme: 'light',
            callback: (token) => {
              avisarToken(token);
            },
            'expired-callback': () => {
              avisarToken(null);
            },
            'error-callback': () => {
              avisarToken(null);
              definirFalhou(true);
            },
          }) ?? null;
      },
      () => {
        if (!cancelado) definirFalhou(true);
      },
    );
    return () => {
      cancelado = true;
      if (idWidget.current !== null) window.turnstile?.remove(idWidget.current);
      idWidget.current = null;
    };
  }, [acao, tentativa]);

  useImperativeHandle(
    ref,
    () => ({
      reiniciar: () => {
        avisarToken(null);
        if (idWidget.current !== null) window.turnstile?.reset(idWidget.current);
      },
    }),
    [],
  );

  return (
    <div className="flex flex-col gap-2">
      <div ref={conteiner} role="group" aria-label="Verificação de segurança" />
      {falhou && (
        <Aviso
          tom="erro"
          acao={
            <Botao
              tamanho="sm"
              onClick={() => {
                definirFalhou(false);
                definirTentativa((anterior) => anterior + 1);
              }}
            >
              Tentar de novo
            </Botao>
          }
        >
          {MENSAGEM_FALHA_TURNSTILE}
        </Aviso>
      )}
    </div>
  );
}
