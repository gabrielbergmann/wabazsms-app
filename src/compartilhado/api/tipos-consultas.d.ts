import type { ErroApi } from './erro-api';

/** Tipagem global do TanStack Query: todo erro é ErroApi e as metas são conhecidas. */
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ErroApi;
    queryMeta: {
      /** A tela mostra o erro sozinha: o tratamento global não exibe toast. */
      erroTratadoNaTela?: boolean;
      /** Consulta da sessão: o 401 é tratado pelo roteador (exigirSessao). */
      sessaoPeloRoteador?: boolean;
    };
    mutationMeta: {
      erroTratadoNaTela?: boolean;
    };
  }
}
