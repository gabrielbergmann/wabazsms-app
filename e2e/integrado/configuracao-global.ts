import { URL_API_LOCAL } from './ambiente-integrado';

export const MENSAGEM_API_FORA =
  'Suba a API local (compose, migrações, pnpm seed:local, modo simulado) antes do e2e integrado.';

/** `globalSetup`: sem a API local respondendo, falha cedo com a orientação (ADR-012). */
export default async function verificarApiLocal(): Promise<void> {
  try {
    const resposta = await fetch(`${URL_API_LOCAL}/v1/saude`);
    if (resposta.ok) return;
  } catch (causa) {
    throw new Error(MENSAGEM_API_FORA, { cause: causa });
  }
  throw new Error(MENSAGEM_API_FORA);
}
