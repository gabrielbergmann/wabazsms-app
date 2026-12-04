/// <reference types="vitest/config" />
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/*
 * O React Compiler entra no dev e no build. Nos testes unitários fica desligado: a
 * memoização que ele injeta cria ramos de "cache" que a cobertura mediria no lugar do
 * código escrito (spec 001, ADR-012). O e2e roda sobre o build, com o compilador.
 */
const emTeste = process.env.VITEST === 'true';

// Porta 5173 já está em uso nesta máquina; o app usa 5180 (dev) e 4180 (preview).
export default defineConfig({
  plugins: [
    react(),
    ...(emTeste ? [] : [babel({ presets: [reactCompilerPreset()] })]),
    tailwindcss(),
  ],
  resolve: { tsconfigPaths: true },
  server: { port: 5180, strictPort: true },
  preview: { port: 4180, strictPort: true },
  build: { sourcemap: false },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/testes/configurar-testes.ts'],
    include: ['src/**/*.spec.{ts,tsx}'],
    env: { TZ: 'America/Sao_Paulo' },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/compartilhado/api/gerado/**',
        'src/compartilhado/ui/base/**',
        'src/**/*.spec.{ts,tsx}',
        'src/testes/**',
        'src/main.tsx',
        'src/**/*.d.ts',
      ],
      reporter: ['text-summary', 'html'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
