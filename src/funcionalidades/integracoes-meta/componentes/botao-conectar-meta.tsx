import { Plug } from 'lucide-react';
import { Botao } from '@/compartilhado/ui/botao';

export const ROTULO_CONECTAR = 'Conectar conta Meta';

export interface PropsBotaoConectarMeta {
  aoClicar: () => void;
  carregando: boolean;
  desabilitado: boolean;
}

/**
 * "Conectar conta Meta" (RF02, RF03): quem decide se aparece é a página (`meta:gerenciar` ou
 * Admin que ainda precisa da 2FA); fica desabilitado com a integração desativada ou sem a 2FA.
 */
export function BotaoConectarMeta({ aoClicar, carregando, desabilitado }: PropsBotaoConectarMeta) {
  return (
    <Botao
      variante="primario"
      icone={<Plug aria-hidden="true" size={15} />}
      carregando={carregando}
      disabled={desabilitado}
      onClick={aoClicar}
    >
      {ROTULO_CONECTAR}
    </Botao>
  );
}
