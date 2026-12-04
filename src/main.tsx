import '@fontsource-variable/inter';
import './app/estilos/globais.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { queryClient } from './app/cliente-consultas';
import { Provedores } from './app/provedores';
import { criarRoteador } from './app/roteador';

// Depois de um deploy, pedaços antigos somem: recarregar busca a versão nova (guia vite).
window.addEventListener('vite:preloadError', () => {
  window.location.reload();
});

const raiz = document.getElementById('raiz');
if (raiz === null) throw new Error('Elemento #raiz não encontrado no index.html.');

const roteador = criarRoteador(queryClient);

createRoot(raiz).render(
  <StrictMode>
    <Provedores cliente={queryClient}>
      <RouterProvider router={roteador} />
    </Provedores>
  </StrictMode>,
);
