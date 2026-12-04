import type {
  ApiTurnstile,
  OpcoesWidgetTurnstile,
} from '@/funcionalidades/acesso/turnstile/carregar-script';

/** Token fictício oficial da Cloudflare para testes. */
export const TOKEN_TURNSTILE_TESTE = 'XXXX.DUMMY.TOKEN.XXXX';

export interface TurnstileFalso extends ApiTurnstile {
  widgets: Map<string, OpcoesWidgetTurnstile>;
  reinicios: number;
  /** Entrega um token ao último widget (como se a verificação tivesse passado). */
  passar: (token?: string) => void;
  expirar: () => void;
  falhar: () => void;
}

/**
 * `window.turnstile` falso: nenhum teste toca a Cloudflare. Com `automatico`, cada widget
 * recebe o token logo ao renderizar e de novo a cada `reset`.
 */
export function instalarTurnstileFalso({ automatico = true } = {}): TurnstileFalso {
  let proximoId = 1;
  const ultimo = () => [...falso.widgets.values()].at(-1);
  const falso: TurnstileFalso = {
    widgets: new Map(),
    reinicios: 0,
    render: (_elemento, opcoes) => {
      const id = `widget-${proximoId++}`;
      falso.widgets.set(id, opcoes);
      if (automatico)
        queueMicrotask(() => {
          opcoes.callback(TOKEN_TURNSTILE_TESTE);
        });
      return id;
    },
    reset: (id) => {
      falso.reinicios += 1;
      const opcoes = falso.widgets.get(id);
      if (automatico && opcoes !== undefined) {
        queueMicrotask(() => {
          opcoes.callback(TOKEN_TURNSTILE_TESTE);
        });
      }
    },
    remove: (id) => {
      falso.widgets.delete(id);
    },
    passar: (token = TOKEN_TURNSTILE_TESTE) => {
      ultimo()?.callback(token);
    },
    expirar: () => {
      ultimo()?.['expired-callback']();
    },
    falhar: () => {
      ultimo()?.['error-callback']();
    },
  };
  window.turnstile = falso;
  return falso;
}

export function removerTurnstileFalso() {
  Reflect.deleteProperty(window, 'turnstile');
}
