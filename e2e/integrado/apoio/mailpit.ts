import { expect } from '@playwright/test';
import { URL_MAILPIT } from '../ambiente-integrado';

interface ListaMensagens {
  messages: { ID: string }[];
}

interface Mensagem {
  Text: string;
  HTML: string;
}

const TIPOS_LINK = {
  confirmacao: /https?:\/\/[^\s"'<>]+\/confirmar-email\?token=[\w-]{43}/,
  redefinicao: /https?:\/\/[^\s"'<>]+\/redefinir-senha\?token=[\w-]{43}/,
  convite: /https?:\/\/[^\s"'<>]+\/convites\/aceitar\?token=[\w-]{43}/,
} as const;

/**
 * Último link de confirmação, de redefinição ou de convite enviado a `destinatario`, esperando até
 * 10 s pelo e-mail no Mailpit (spec 002, ADR-012).
 */
export async function lerLinkDoEmail(
  destinatario: string,
  tipo: keyof typeof TIPOS_LINK,
): Promise<string> {
  const resultado = { link: '' };
  await expect
    .poll(
      async () => {
        const busca = new URLSearchParams({ query: `to:"${destinatario}"` });
        const lista = (await (
          await fetch(`${URL_MAILPIT}/api/v1/search?${busca.toString()}`)
        ).json()) as ListaMensagens;
        for (const { ID } of lista.messages) {
          const mensagem = (await (
            await fetch(`${URL_MAILPIT}/api/v1/message/${ID}`)
          ).json()) as Mensagem;
          const achado = TIPOS_LINK[tipo].exec(`${mensagem.Text}\n${mensagem.HTML}`);
          if (achado !== null) {
            resultado.link = achado[0].replaceAll('&amp;', '&');
            return true;
          }
        }
        return false;
      },
      { timeout: 10_000, message: `e-mail de ${tipo} para ${destinatario}` },
    )
    .toBe(true);
  return resultado.link;
}

/** Caminho do app (sem a origem) a partir do link do e-mail. */
export function caminhoDoLink(link: string): string {
  const url = new URL(link);
  return `${url.pathname}${url.search}`;
}
