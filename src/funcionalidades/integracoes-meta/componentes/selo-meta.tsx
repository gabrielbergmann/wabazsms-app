import { SeloStatus } from '@/compartilhado/ui/selo-status';
import type { ConfigSeloMeta } from '../dominio/rotulos-meta';

/** Selo de um texto da Meta: valor fora do mapa mostra o valor bruto na dica (RF15). */
export function SeloMeta({ selo }: { selo: ConfigSeloMeta }) {
  const conteudo = (
    <SeloStatus tom={selo.tom} ponto>
      {selo.rotulo}
    </SeloStatus>
  );
  if (selo.valorBruto === undefined) return conteudo;
  return (
    <span title={`Valor da Meta: ${selo.valorBruto}`}>
      {conteudo}
      <span className="sr-only"> (valor da Meta: {selo.valorBruto})</span>
    </span>
  );
}
