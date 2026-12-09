import { Aviso } from '@/compartilhado/ui/aviso';

export const TEXTO_META_DESATIVADA = 'A integração com a Meta não está configurada neste ambiente.';

/** Integração desativada (`habilitado: false`, RF01): nenhuma rota da Meta é chamada. */
export function AvisoMetaDesativada() {
  return <Aviso tom="info">{TEXTO_META_DESATIVADA}</Aviso>;
}
