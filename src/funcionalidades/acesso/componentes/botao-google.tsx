import {
  getIniciarLoginGoogleUrl,
  useObterOpcoesAutenticacao,
} from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { configuracao } from '@/compartilhado/configuracao';
import { Botao } from '@/compartilhado/ui/botao';
import { caminhoSeguro } from '@/compartilhado/utilitarios/caminho-seguro';

/** RNF04: as opções de entrada mudam raramente; no máximo uma consulta a cada 5 min. */
const VALIDADE_OPCOES_MS = 5 * 60_000;

/** Endereço de início do login com Google, com o retorno saneado (ADR-004). */
export function urlInicioGoogle(voltar: string | null): string {
  const retorno = encodeURIComponent(caminhoSeguro(voltar));
  return `${configuracao.urlApi}${getIniciarLoginGoogleUrl()}?retorno=${retorno}`;
}

function IconeGoogle() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 48 48">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
      />
    </svg>
  );
}

/**
 * "Continuar com Google" (RF19): só aparece com `googleHabilitado: true`; enquanto carrega
 * ou com erro, não existe. Navega a página inteira para a API (o consentimento do Google
 * não funciona por `fetch`).
 */
export function BotaoGoogle({ voltar }: { voltar: string | null }) {
  const opcoes = useObterOpcoesAutenticacao({
    query: { staleTime: VALIDADE_OPCOES_MS, retry: false, meta: { erroTratadoNaTela: true } },
  });
  if (opcoes.data?.googleHabilitado !== true) return null;
  return (
    <div className="flex flex-col gap-4">
      <Botao
        type="button"
        tamanho="lg"
        className="w-full"
        icone={<IconeGoogle />}
        onClick={() => {
          window.location.assign(urlInicioGoogle(voltar));
        }}
      >
        Continuar com Google
      </Botao>
      <div className="flex items-center gap-3 text-[12.5px] text-texto-3">
        <span aria-hidden="true" className="h-px flex-1 bg-borda" />
        ou
        <span aria-hidden="true" className="h-px flex-1 bg-borda" />
      </div>
    </div>
  );
}
