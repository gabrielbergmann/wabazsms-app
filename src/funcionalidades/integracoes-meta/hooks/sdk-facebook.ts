/*
 * SDK do Facebook para JavaScript (spec 006, ADR-002): inserido só no clique de "Conectar
 * conta Meta" ou "Reautorizar", uma vez por carregamento da página. Nenhum teste carrega o
 * script real: eles instalam um `window.FB` falso.
 */

/** Opções de `FB.init` usadas pelo app. */
export interface OpcoesInicioFacebook {
  appId: string;
  version: string;
  xfbml: false;
  cookie: false;
}

/** Opções de `FB.login` do Cadastro Incorporado (RF05). */
export interface OpcoesLoginFacebook {
  config_id: string;
  response_type: 'code';
  override_default_response_type: true;
  extras: { setup: Record<string, never>; version?: string };
}

/** Resposta de `FB.login`: com o fluxo concluído, `authResponse.code` traz o código. */
export interface RespostaLoginFacebook {
  authResponse?: { code?: string | null } | null;
  status?: string;
}

/** Parte de `window.FB` usada pelo app. */
export interface SdkFacebook {
  init: (opcoes: OpcoesInicioFacebook) => void;
  login: (
    aoResponder: (resposta: RespostaLoginFacebook) => void,
    opcoes: OpcoesLoginFacebook,
  ) => void;
}

declare global {
  interface Window {
    FB?: SdkFacebook;
    fbAsyncInit?: () => void;
  }
}

export const URL_SDK_FACEBOOK = 'https://connect.facebook.net/pt_BR/sdk.js';
export const TEMPO_LIMITE_SDK_MS = 15_000;

export interface ConfiguracaoSdkFacebook {
  appId: string;
  graphVersao: string;
}

let carregamento: Promise<SdkFacebook> | null = null;

/**
 * Carrega e inicializa o SDK (RF03): com `window.FB` já na página, devolve-o; senão insere o
 * script uma única vez e espera o `fbAsyncInit`, que chama `FB.init` com o `appId` e a versão
 * da Graph API da configuração. Numa falha (bloqueador, rede, tempo limite), remove o script
 * e a próxima chamada tenta de novo.
 */
export function carregarSdkFacebook(configuracao: ConfiguracaoSdkFacebook): Promise<SdkFacebook> {
  if (window.FB !== undefined) return Promise.resolve(window.FB);
  carregamento ??= new Promise<SdkFacebook>((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = URL_SDK_FACEBOOK;
    script.async = true;
    script.defer = true;
    script.crossOrigin = 'anonymous';

    function encerrar() {
      clearTimeout(limite);
      carregamento = null;
      delete window.fbAsyncInit;
    }

    function falhar(motivo: string) {
      encerrar();
      script.remove();
      rejeitar(new Error(motivo));
    }

    const limite = setTimeout(() => {
      falhar('O SDK do Facebook não carregou no tempo limite.');
    }, TEMPO_LIMITE_SDK_MS);

    window.fbAsyncInit = () => {
      const sdk = window.FB;
      if (sdk === undefined) {
        falhar('O SDK do Facebook carregou sem a API.');
        return;
      }
      sdk.init({
        appId: configuracao.appId,
        version: configuracao.graphVersao,
        xfbml: false,
        cookie: false,
      });
      encerrar();
      resolver(sdk);
    };
    script.addEventListener('error', () => {
      falhar('O SDK do Facebook não carregou.');
    });
    document.body.append(script);
  });
  return carregamento;
}
