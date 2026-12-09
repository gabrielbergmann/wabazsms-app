/** Só aceita caminho interno ("/x"); qualquer outro valor vira "/" (evita redirecionamento aberto). */
export function caminhoSeguro(voltar: string | null | undefined): string {
  if (!voltar?.startsWith('/') || voltar.startsWith('//') || voltar.startsWith('/\\')) return '/';
  return voltar;
}

/** Caminho interno válido, ou `null` (link de notificação que não deve ser seguido, RF30 da 003). */
export function caminhoInterno(link: string | null | undefined): string | null {
  return link !== null && link !== undefined && caminhoSeguro(link) === link ? link : null;
}

/**
 * Endereço externo que pode virar link (`target="_blank"`, skill `seguranca`): só `https:` e,
 * sem `exigirHttps`, também `http:` (ex.: Termos no ambiente local). Qualquer outro esquema
 * (`javascript:`, `data:`...) ou texto que não é URL vira `null`.
 */
export function urlExternaSegura(
  url: string | null | undefined,
  { exigirHttps = false }: { exigirHttps?: boolean } = {},
): string | null {
  if (url === null || url === undefined) return null;
  let protocolo: string;
  try {
    protocolo = new URL(url).protocol;
  } catch {
    // Texto que não é URL absoluta: não vira link.
    return null;
  }
  if (protocolo === 'https:' || (!exigirHttps && protocolo === 'http:')) return url;
  return null;
}
