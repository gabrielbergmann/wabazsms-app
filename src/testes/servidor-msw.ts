import { setupServer } from 'msw/node';

/** Servidor MSW único dos testes: requisição sem handler falha o teste. */
export const servidor = setupServer();

/** Endereço da API nos testes (VITE_API_URL ausente -> padrão local). */
export const URL_API = 'http://localhost:3333';
