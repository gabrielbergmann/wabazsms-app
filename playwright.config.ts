import { defineConfig, devices } from '@playwright/test';
import { PORTA_PREVIEW as PORTA, URL_API_SIMULADA } from './e2e/ambiente';
import { CHAVE_SITE_TURNSTILE_TESTE } from './e2e/apoio/turnstile';

export default defineConfig({
  testDir: './e2e',
  // Os fluxos contra a API local real têm configuração própria (playwright.integrado.config.ts).
  testIgnore: ['integrado/**'],
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  failOnFlakyTests: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: `http://localhost:${String(PORTA)}`,
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Testa o artefato de produção: VITE_API_URL é embutida no build.
    command: `pnpm build && pnpm preview --port ${String(PORTA)} --strictPort`,
    url: `http://localhost:${String(PORTA)}`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { VITE_API_URL: URL_API_SIMULADA, VITE_TURNSTILE_CHAVE_SITE: CHAVE_SITE_TURNSTILE_TESTE },
  },
});
