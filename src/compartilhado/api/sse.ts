import type { QueryClient } from '@tanstack/react-query';
import { z } from 'zod';

/*
 * Catálogo de eventos do fluxo GET /v1/eventos (spec 003 da API, seção "SSE"). O OpenAPI só
 * descreve a rota (`assinarEventos`, `text/event-stream`), não os eventos: por isso os nomes
 * e o corpo de `sessao.encerrada` ficam aqui, num lugar só.
 */

/** Eventos que só pedem para recarregar recursos (o `data` traz no máximo o `id`). */
export const TIPOS_EVENTO = [
  'pedido.atualizado',
  'carteira.atualizada',
  'notificacao.criada',
  'organizacao.atualizada',
  'meta.bm_sincronizada',
] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

/** A API avisa que o fluxo desta sessão acabou e fecha a conexão em seguida. */
export const EVENTO_SESSAO_ENCERRADA = 'sessao.encerrada';

const esquemaSessaoEncerrada = z.object({
  motivo: z.enum(['SESSAO', 'MEMBRO', 'ORGANIZACAO_TROCADA']),
});

export type MotivoSessaoEncerrada = z.infer<typeof esquemaSessaoEncerrada>['motivo'];

/** Lê o `motivo` do evento; corpo fora do contrato vale como sessão encerrada. */
export function lerMotivoSessaoEncerrada(dados: string): MotivoSessaoEncerrada {
  try {
    const lido = esquemaSessaoEncerrada.safeParse(JSON.parse(dados));
    return lido.success ? lido.data.motivo : 'SESSAO';
  } catch {
    // JSON inválido: o lado seguro é tratar como sessão encerrada.
    return 'SESSAO';
  }
}

export const ESPERA_INICIAL_MS = 1_000;
export const ESPERA_MAXIMA_MS = 30_000;

/** Espera antes da tentativa `tentativa` (0, 1, 2...): 1 s, 2 s, 4 s ... até 30 s. */
export function esperaReconexao(tentativa: number): number {
  return Math.min(ESPERA_INICIAL_MS * 2 ** tentativa, ESPERA_MAXIMA_MS);
}

/** Parte do EventSource que o fluxo usa; permite trocar a fonte nos testes. */
export interface FonteEventos {
  readonly readyState: number;
  onopen: ((evento: Event) => unknown) | null;
  onerror: ((evento: Event) => unknown) | null;
  addEventListener(tipo: string, ouvinte: (evento: MessageEvent<string>) => void): void;
  close(): void;
}

export interface OpcoesFluxoEventos<Tipo extends string> {
  url: string;
  tipos: readonly Tipo[];
  aoEvento: (tipo: Tipo, dados: string) => void;
  /** Chamado a cada conexão aberta; `reconexao` é falso só na primeira. */
  aoConectar?: (reconexao: boolean) => void;
  criarFonte?: (url: string) => FonteEventos;
}

const FECHADA = 2;

function criarEventSource(url: string): FonteEventos {
  return new EventSource(url, { withCredentials: true });
}

/**
 * Abre o fluxo SSE com cookie e reconecta com espera crescente quando o navegador desiste
 * (conexão fechada). Devolve a função que encerra o fluxo de vez.
 */
export function abrirFluxoEventos<Tipo extends string>({
  url,
  tipos,
  aoEvento,
  aoConectar,
  criarFonte = criarEventSource,
}: OpcoesFluxoEventos<Tipo>): () => void {
  let fonte: FonteEventos | null = null;
  let temporizador: ReturnType<typeof setTimeout> | null = null;
  let tentativa = 0;
  let jaConectou = false;
  let encerrado = false;

  function conectar() {
    const atual = criarFonte(url);
    fonte = atual;
    atual.onopen = () => {
      tentativa = 0;
      aoConectar?.(jaConectou);
      jaConectou = true;
    };
    atual.onerror = () => {
      // Com a conexão ainda viva, o próprio EventSource tenta de novo; só agimos se fechou.
      if (atual.readyState !== FECHADA || encerrado) return;
      atual.close();
      temporizador = setTimeout(conectar, esperaReconexao(tentativa));
      tentativa += 1;
    };
    for (const tipo of tipos) {
      atual.addEventListener(tipo, (evento) => {
        aoEvento(tipo, evento.data);
      });
    }
  }

  conectar();

  return () => {
    encerrado = true;
    if (temporizador !== null) clearTimeout(temporizador);
    fonte?.close();
  };
}

/**
 * Invalida todas as consultas de um recurso: as chaves geradas pelo Orval começam pelo
 * caminho da rota (`['/v1/pedidos', parametros]`), então o prefixo pega lista e detalhe.
 */
export function invalidarRecurso(queryClient: QueryClient, prefixo: string): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (consulta) => {
      const [primeira] = consulta.queryKey;
      return typeof primeira === 'string' && primeira.startsWith(prefixo);
    },
  });
}
