import { Aviso } from '@/compartilhado/ui/aviso';
import { TEXTO_SEM_GARANTIA } from '../dominio/regras-landing';

/** RF05 (RF-LP-08): aviso fixo na lista, no detalhe e na publicação. */
export function AvisoSemGarantia({ className }: { className?: string }) {
  return (
    <Aviso tom="info" {...(className !== undefined && { className })}>
      {TEXTO_SEM_GARANTIA}
    </Aviso>
  );
}
