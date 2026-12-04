import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { criarClienteTeste, organizacaoDeTeste, sessaoDeTeste } from '@/testes/renderizar';
import { usePermissao } from './use-permissao';

function envolver(sessao: ReturnType<typeof sessaoDeTeste>) {
  const cliente = criarClienteTeste();
  cliente.setQueryData(chaveSessao(), sessao);
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
  );
}

describe('usePermissao', () => {
  it('lê os perfis da sessão em cache', () => {
    const operador = sessaoDeTeste({
      organizacaoAtiva: organizacaoDeTeste('OPERADOR', { id: '1', nome: 'Empresa Y' }),
    });
    const { result } = renderHook(() => usePermissao(), { wrapper: envolver(operador) });
    expect(result.current.perfis).toEqual(['OPERADOR']);
    expect(result.current.pode('comprarNumero')).toBe(true);
    expect(result.current.pode('carteira')).toBe(false);
  });
});
