import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { limparToasts } from '@/compartilhado/ui/toast';
import { servidor } from './servidor-msw';

beforeAll(() => {
  servidor.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  limparToasts();
  servidor.resetHandlers();
});

afterAll(() => {
  servidor.close();
});
