---
name: playwright
description: >-
  Testes de ponta a ponta com Playwright 1.65 no wabazsms-app, em e2e/, para os fluxos
  críticos de cadastro, login, recarga, compra e recebimento do código, com a API
  simulada por context.route ou API de teste local, nunca provedores reais. Use ao
  escrever ou corrigir teste e2e, configurar playwright.config.ts, criar fixture,
  simular resposta da API ou SSE, reaproveitar login com storageState por perfil ou
  investigar teste instável. Não use para testes unitários de componente (skill vitest).
---

# Playwright (ponta a ponta do app)

## Visão geral

`pnpm test:e2e` sobe o **build** do app (`pnpm build && pnpm preview`) e roda os fluxos
críticos em Chromium. A API é simulada por padrão (host fictício `http://api.e2e.test`
interceptado); dinheiro, SMS e Meta reais nunca entram no teste.

## Regras (faça)

- Um arquivo por fluxo em `e2e/<funcionalidade>/`, com caminho feliz e erros do usuário:
  cadastro, login, recarga (incluindo reenvio com a mesma `Idempotency-Key`), compra
  (incluindo perfil sem permissão) e recebimento do código (SSE).
- Use a fixture `api` de `e2e/fixtures.ts`: registra uma rede de segurança que responde
  501 e **falha o teste** para qualquer chamada sem simulação; as simulações do teste,
  registradas depois, têm prioridade (ordem inversa do registro).

  ```ts
  test('compra com saldo insuficiente mostra mensagem amigável', async ({ page, api }) => {
    await api.entrarComo('operador');
    await api.responder('POST', '/pedidos', 422, problema('Saldo insuficiente para esta compra.'));
    await page.goto('/pedidos/novo');
    await page.getByRole('button', { name: 'Comprar' }).click();
    await expect(page.getByText('Saldo insuficiente para esta compra.')).toBeVisible();
  });
  ```

  `problema(detalhe)` é um utilitário de `e2e/fixtures.ts` que monta o corpo Problem
  Details no formato da API (campos de extensão a confirmar na spec de erros).
- Registre as simulações **antes** do `page.goto`. Tipar os corpos com os modelos e as
  fábricas `*.faker.ts` do Orval; caminhos vêm do OpenAPI, nunca inventados.
- Localize por papel e nome (`getByRole`, `getByLabel`, `getByText`); `getByTestId` só
  sem alternativa. Asserção sempre web-first: `await expect(loc).toBeVisible()`.
- No modo `api-teste`, faça login uma vez por perfil no projeto `setup` e reaproveite com
  `test.use({ storageState: 'playwright/.auth/<perfil>.json' })` por arquivo.
- Mantenha no config: `retries: 0`, `failOnFlakyTests: true`, `forbidOnly: true`,
  `trace: 'retain-on-failure'`, `serviceWorkers: 'block'`, `timezoneId:
  'America/Sao_Paulo'`, `locale: 'pt-BR'`.
- Falhou? Abra o trace (`pnpm exec playwright show-trace`) e corrija a causa.

## Anti-padrões (não faça)

- Esperar tempo fixo ou checar sem esperar.

  ```ts
  // errado
  await page.waitForTimeout(2000);
  expect(await page.getByText('Pago').isVisible()).toBe(true);
  ```

- Chamar API de produção, provedor de número, Mercado Pago, Meta ou chave de IA.
- Commitar `playwright/.auth/` (tem cookie de sessão) ou usar credencial real.
- `webServer` com `pnpm dev` (não testa o build) ou `retries` para esconder instabilidade.
- Corpo simulado escrito à mão sem tipo do Orval (o teste fica verde quando a API muda).
- Teste que depende de outro teste ou da ordem de execução.
- Levar para o e2e regra que cabe em teste unitário.

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/playwright.md`
- PRD: `../wabazsms-docs/prd.md` (Stack técnica, ADR-009, ADR-012, ADR-014, RNF-13, RNF-14, Matriz de permissões)
- Skills relacionadas: `.agents/skills/tecnologias/vitest/`,
  `.agents/skills/tecnologias/orval/`, `.agents/skills/tecnologias/react-router/`,
  `.agents/skills/seguranca/`
