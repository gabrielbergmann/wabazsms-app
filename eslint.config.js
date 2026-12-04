import { readdirSync } from 'node:fs';
import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Pastas de src/funcionalidades: cada uma não pode importar as outras (spec 001, ADR-006). */
const funcionalidades = readdirSync(new URL('./src/funcionalidades', import.meta.url), {
  withFileTypes: true,
})
  .filter((entrada) => entrada.isDirectory())
  .map((entrada) => entrada.name);

const proibirBase = {
  group: ['@/compartilhado/ui/base/*', '**/ui/base/*'],
  message:
    'Componentes do shadcn (ui/base) só podem ser usados pelos componentes de src/compartilhado/ui.',
};

/** @type {import('eslint').Linter.Config[]} */
const fronteirasFuncionalidades = funcionalidades.map((nome) => ({
  files: [`src/funcionalidades/${nome}/**/*.{ts,tsx}`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          proibirBase,
          {
            group: [
              ...funcionalidades
                .filter((outra) => outra !== nome)
                .flatMap((outra) => [
                  `@/funcionalidades/${outra}/**`,
                  `**/funcionalidades/${outra}/**`,
                ]),
              '@/app/**',
            ],
            message:
              'Uma funcionalidade não importa outra nem o app. Suba o que for comum para src/compartilhado.',
          },
        ],
      },
    ],
  },
}));

export default defineConfig(
  {
    ignores: [
      'dist/**',
      'dist-e2e-integrado/**',
      'playwright-report-integrado/**',
      'coverage/**',
      '.vitest/**',
      'playwright-report/**',
      'test-results/**',
      'src/compartilhado/api/gerado/**',
    ],
  },
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        project: ['./tsconfig.json', './tsconfig.node.json', './tsconfig.e2e.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // O React Router usa `throw redirect(...)` (um Response) para desviar a navegação.
      '@typescript-eslint/only-throw-error': [
        'error',
        { allow: [{ from: 'lib', name: 'Response' }], allowRethrowing: true },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    rules: {
      'no-console': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'Proibido renderizar HTML vindo de fora (constituição, seção 11).',
        },
        {
          selector: 'MemberExpression[object.name=/^(localStorage|sessionStorage)$/]',
          message: 'O app não guarda dado em localStorage/sessionStorage (constituição, seção 11).',
        },
      ],
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [proibirBase] }] },
  },
  {
    files: ['src/compartilhado/**/*.{ts,tsx}'],
    ignores: ['src/compartilhado/ui/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            proibirBase,
            {
              group: ['@/app/**', '@/funcionalidades/**', '**/app/**', '**/funcionalidades/**'],
              message: 'src/compartilhado não importa de src/app nem de src/funcionalidades.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/compartilhado/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/app/**', '@/funcionalidades/**'],
              message: 'src/compartilhado não importa de src/app nem de src/funcionalidades.',
            },
          ],
        },
      ],
    },
  },
  ...fronteirasFuncionalidades,
  {
    files: ['**/*.spec.{ts,tsx}', 'e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  eslintConfigPrettier,
);
