/** Só aceita caminho interno ("/x"); qualquer outro valor vira "/" (evita redirecionamento aberto). */
export function caminhoSeguro(voltar: string | null | undefined): string {
  if (!voltar?.startsWith('/') || voltar.startsWith('//') || voltar.startsWith('/\\')) return '/';
  return voltar;
}
