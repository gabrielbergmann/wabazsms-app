/** API local real (compose, migrações, seed e modo simulado já de pé). */
export const URL_API_LOCAL = 'http://localhost:3333';
/** Mailpit do compose da API (interface web e API HTTP). */
export const URL_MAILPIT = 'http://localhost:8125';
/** O `Origin` precisa ser o `APP_URL` local da API (CORS): preview na porta 5180. */
export const PORTA_APP_INTEGRADO = 5180;
export const URL_APP_INTEGRADO = `http://localhost:${String(PORTA_APP_INTEGRADO)}`;
