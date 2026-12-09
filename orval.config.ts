import { defineConfig } from 'orval';

/**
 * Contrato da API (ADR-010): o OpenAPI exportado pelo wabazsms-api.
 * `ORVAL_OPENAPI` troca o caminho sem editar este arquivo.
 */
const ENTRADA = process.env.ORVAL_OPENAPI ?? '../wabazsms-api/openapi.json';

export default defineConfig({
  wabazsms: {
    input: { target: ENTRADA },
    output: {
      mode: 'tags-split',
      client: 'react-query',
      httpClient: 'fetch',
      target: 'src/compartilhado/api/gerado/hooks',
      schemas: 'src/compartilhado/api/gerado/modelos',
      clean: true,
      formatter: 'prettier',
      mock: { generators: [{ type: 'msw' }, { type: 'faker' }] },
      override: {
        mutator: { path: 'src/compartilhado/api/cliente-http.ts', name: 'clienteHttp' },
        fetch: { includeHttpResponseReturnType: false },
        query: { signal: true },
        // O projeto usa `exactOptionalPropertyTypes`: o mock omite o campo opcional em vez de
        // escrever `undefined` nele.
        mock: { exactOptional: true },
      },
    },
  },
  wabazsmsZod: {
    input: { target: ENTRADA },
    output: {
      mode: 'tags-split',
      client: 'zod',
      target: 'src/compartilhado/api/gerado/zod',
      fileExtension: '.zod.ts',
      clean: true,
      formatter: 'prettier',
      override: { zod: { version: 4 } },
    },
  },
});
