import { ExternalLink } from 'lucide-react';
import { urlExternaSegura } from '@/compartilhado/utilitarios/caminho-seguro';

/** Endereço público ou da prévia, aberto em outra aba sem `opener` nem `referrer` (RNF02). */
export function LinkEndereco({ url, rotulo }: { url: string | null; rotulo?: string }) {
  const segura = urlExternaSegura(url);
  if (segura === null) return <span>{url ?? '—'}</span>;
  return (
    <a
      href={segura}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-medium break-all underline"
    >
      {rotulo ?? segura}
      <ExternalLink aria-hidden="true" size={13} />
    </a>
  );
}
