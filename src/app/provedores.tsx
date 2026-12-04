import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Toaster } from '@/compartilhado/ui/toast';

export function Provedores({ cliente, children }: { cliente: QueryClient; children: ReactNode }) {
  return (
    <QueryClientProvider client={cliente}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}
