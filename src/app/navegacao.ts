/**
 * Ponte para navegar fora de componente (tratamento global de erro). O roteador registra
 * a própria função de navegação ao ser criado; sem registro, recarrega a página.
 */
type FuncaoNavegar = (destino: string) => Promise<void>;

let navegarRegistrado: FuncaoNavegar | null = null;

export function registrarNavegacao(navegar: FuncaoNavegar | null) {
  navegarRegistrado = navegar;
}

export async function navegar(destino: string): Promise<void> {
  if (navegarRegistrado === null) {
    window.location.assign(destino);
    return;
  }
  await navegarRegistrado(destino);
}
