import { expect, test } from '@playwright/test';
import { simularTurnstile } from '../../apoio/turnstile';
import { criarContaDeTeste } from '../apoio/conta';
import { adicionarSaldoSimulado } from '../apoio/saldo';

const SALDO_INICIAL = 5_000;

/**
 * Spec 007 (critério opcional): cria, preenche as seis etapas, publica por 24 h com saldo
 * simulado e abre o endereço público `http://{slug}.lp.localhost:3333`.
 */
test('cria, preenche as etapas, publica por 24 h e o endereço responde 200', async ({
  page,
  context,
}) => {
  test.setTimeout(120_000);
  await simularTurnstile(context);
  await criarContaDeTeste(page.request);
  await adicionarSaldoSimulado(page.request, SALDO_INICIAL);
  const slug = `e2e-${Date.now().toString(36)}`;
  const salvarEContinuar = page.getByRole('button', { name: 'Salvar e continuar' });

  await page.goto('/landings/nova');
  await page.getByRole('textbox', { name: 'Nome da página' }).fill('Landing e2e');
  await page.getByRole('textbox', { name: 'Endereço (slug)' }).fill(slug);
  await page.getByRole('button', { name: 'Criar e continuar' }).click();
  await expect(page).toHaveURL(/\/landings\/[0-9a-f-]{36}\/editar\?etapa=empresa$/);

  await page.getByRole('textbox', { name: 'Nome da empresa' }).fill('Atlas Comunicação Digital');
  await page.getByRole('textbox', { name: 'Descrição curta' }).fill('Estratégia digital.');
  await salvarEContinuar.click();
  await expect(page).toHaveURL(/etapa=contato$/);

  await page.getByRole('textbox', { name: 'E-mail' }).fill('contato@atlas.test');
  await page.getByRole('textbox', { name: 'WhatsApp' }).fill('11988427310');
  await page.getByRole('textbox', { name: 'Endereço', exact: true }).fill('Av. Paulista, 1000');
  await page.getByRole('textbox', { name: 'Cidade' }).fill('São Paulo');
  await page.getByRole('combobox', { name: 'UF' }).selectOption('SP');
  await salvarEContinuar.click();
  await expect(page).toHaveURL(/etapa=institucional$/);

  await page.getByRole('textbox', { name: 'Sobre a empresa' }).fill('Agência de marketing.');
  await page.getByRole('button', { name: 'Adicionar produto ou serviço' }).click();
  await page.getByRole('textbox', { name: 'Nome do item 1' }).fill('Mídia paga');
  await salvarEContinuar.click();
  await expect(page).toHaveURL(/etapa=legal$/);

  await page.getByRole('button', { name: 'Usar modelo' }).click();
  await expect(page.getByRole('textbox', { name: 'Termos de Uso' })).not.toHaveValue('');
  await salvarEContinuar.click();
  await expect(page).toHaveURL(/etapa=identidade$/);

  await expect(page.getByRole('group', { name: 'Modelo' })).toBeVisible();
  await salvarEContinuar.click();
  await expect(page).toHaveURL(/etapa=publicacao$/);

  await expect(page.getByTitle('Prévia da landing')).toBeVisible();
  await expect(page.getByText('Tudo preenchido para publicar.')).toBeVisible();
  await page.getByRole('button', { name: 'Publicar landing page' }).click();
  const modal = page.getByRole('dialog', { name: 'Publicar landing page' });
  await modal.getByText('24 horas').click();
  await modal.getByRole('checkbox').check();
  await modal.getByRole('button', { name: 'Continuar' }).click();
  await page
    .getByRole('dialog', { name: 'Confirmar publicação' })
    .getByRole('button', { name: 'Publicar e pagar' })
    .click();

  await expect(page).toHaveURL(/\/landings\/[0-9a-f-]{36}$/);
  await expect(page.getByText('Publicada', { exact: true })).toBeVisible();
  const endereco = page.getByRole('link', {
    name: new RegExp(`^http://${slug}\\.lp\\.localhost:3333/?$`),
  });
  await expect(endereco).toBeVisible();
  const resposta = await page.goto((await endereco.getAttribute('href')) ?? '');
  expect(resposta?.status()).toBe(200);
});
