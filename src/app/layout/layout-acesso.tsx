import { Outlet } from 'react-router';
import { SimboloMarca } from '@/compartilhado/ui/simbolo-marca';

/** Layout das telas de acesso: logo e cartão central, sem menu. */
export function LayoutAcesso() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="mb-6 flex items-center gap-2.5">
        <SimboloMarca />
        <span className="text-[15px] font-semibold">WabazSMS</span>
      </div>
      <main
        id="conteudo"
        className="w-full max-w-[440px] animate-entrar rounded-cartao border border-borda bg-superficie p-6"
      >
        <Outlet />
      </main>
    </div>
  );
}
