import { BotaoCopiar } from '@/compartilhado/ui/botao-copiar';

/** Objeto livre devolvido pela API (dados da auditoria, conteúdo da landing), só leitura. */
export function BlocoJson({ titulo, valor }: { titulo: string; valor: unknown }) {
  const texto = JSON.stringify(valor, null, 2);
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13.5px] font-semibold">{titulo}</h3>
        <BotaoCopiar texto={texto} rotulo={`Copiar ${titulo.toLowerCase()}`} variante="fantasma" />
      </div>
      <pre className="m-0 max-h-[420px] overflow-auto rounded-padrao border border-borda bg-superficie-2 p-3 font-mono text-[12.5px] leading-[1.6] break-all whitespace-pre-wrap">
        {texto}
      </pre>
    </section>
  );
}
