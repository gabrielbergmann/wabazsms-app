import type { RouteObject } from 'react-router';

/** Entrar e cadastro: o roteador acrescenta `redirecionarSeAutenticado` (RF21). */
export const rotasEntrada: RouteObject[] = [
  {
    path: 'entrar',
    handle: { titulo: 'Entrar' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-entrar')).PaginaEntrar }),
  },
  {
    path: 'cadastro',
    handle: { titulo: 'Criar conta' },
    lazy: async () => ({ Component: (await import('./paginas/pagina-cadastro')).PaginaCadastro }),
  },
];

/** Telas de acesso abertas (sem sessão). */
export const rotasAcessoPublicas: RouteObject[] = [
  {
    path: 'entrar/segundo-fator',
    handle: { titulo: 'Verificação em duas etapas' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-segundo-fator')).PaginaSegundoFator,
    }),
  },
  {
    path: 'esqueci-senha',
    handle: { titulo: 'Esqueci minha senha' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-esqueci-senha')).PaginaEsqueciSenha,
    }),
  },
  {
    path: 'redefinir-senha',
    handle: { titulo: 'Redefinir senha' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-redefinir-senha')).PaginaRedefinirSenha,
    }),
  },
  {
    path: 'convites/aceitar',
    handle: { titulo: 'Convite' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-aceitar-convite')).PaginaAceitarConvite,
    }),
  },
];

/** `/confirmar-email`: com `?token=` é pública; sem token o roteador exige sessão (ADR-008). */
export const rotasConfirmacaoEmail: RouteObject[] = [
  {
    path: 'confirmar-email',
    handle: { titulo: 'Confirme seu e-mail' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-confirmar-email')).PaginaConfirmarEmail,
    }),
  },
];

/** Telas de acesso que exigem sessão, mas não cadastro completo. */
export const rotasAcessoComSessao: RouteObject[] = [
  {
    path: 'completar-cadastro',
    handle: { titulo: 'Complete seu cadastro' },
    lazy: async () => ({
      Component: (await import('./paginas/pagina-completar-cadastro')).PaginaCompletarCadastro,
    }),
  },
];
