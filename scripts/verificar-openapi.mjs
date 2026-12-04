// Roda antes do Orval em `pnpm api:gerar`: falha com mensagem clara se o OpenAPI não existir.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const caminho = process.env.ORVAL_OPENAPI ?? '../wabazsms-api/openapi.json';

if (!existsSync(resolve(process.cwd(), caminho))) {
  process.stderr.write(
    `Arquivo do OpenAPI não encontrado em ${caminho}. ` +
      'Gere-o na API com `pnpm openapi:exportar` e rode de novo.\n',
  );
  process.exit(1);
}
