import { defineConfig, devices } from '@playwright/test';
import { CHAVE_SITE_TURNSTILE_TESTE } from './e2e/apoio/turnstile';
import {
  PORTA_APP_INTEGRADO as PORTA,
  URL_API_LOCAL,
  URL_APP_INTEGRADO,
} from './e2e/integrado/ambiente-integrado';

/**
 * E2E contra a API local real em modo simulado (spec 002, ADR-012). A API, o banco, o Redis
 * e o Mailpit precisam estar de pé antes; o `globalSetup` confere.
 */
export default defineConfig({
  testDir: './e2e/integrado',
  globalSetup: './e2e/integrado/configuracao-global.ts',
  // Um por vez: o limite de autenticação da API é por IP.
  workers: 1,
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-integrado' }]],
  use: {
    baseURL: URL_APP_INTEGRADO,
    trace: 'retain-on-failure',
    serviceWorkers: 'block',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `vite build --outDir dist-e2e-integrado && vite preview --outDir dist-e2e-integrado --port ${String(PORTA)} --strictPort`,
    url: URL_APP_INTEGRADO,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { VITE_API_URL: URL_API_LOCAL, VITE_TURNSTILE_CHAVE_SITE: CHAVE_SITE_TURNSTILE_TESTE },
  },
});
