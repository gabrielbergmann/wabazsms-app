import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';

test('local sem Google: o botão não aparece em /entrar nem em /cadastro', async ({
  page,
  context,
}) => {
  await simularTurnstile(context);
  for (const caminho of ['/entrar', '/cadastro']) {
    const opcoes = page.waitForResponse((resposta) =>
      resposta.url().endsWith('/v1/autenticacao/opcoes'),
    );
    await page.goto(caminho);
    expect(await (await opcoes).json()).toEqual({ googleHabilitado: false });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continuar com Google' })).toHaveCount(0);
  }
});
