/** `lazy` das rotas provisórias: a página só é baixada quando a rota abre. */
export async function carregarPaginaEmConstrucao() {
  const modulo = await import('./pagina-em-construcao');
  return { Component: modulo.PaginaEmConstrucao };
}
