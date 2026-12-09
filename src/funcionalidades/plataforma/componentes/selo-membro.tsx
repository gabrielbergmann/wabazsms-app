import { statusMembro } from '@/compartilhado/dominio/organizacao';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { SeloStatus } from '@/compartilhado/ui/selo-status';

function ehChave<Mapa extends object>(
  mapa: Mapa,
  valor: string,
): valor is Extract<keyof Mapa, string> {
  return Object.hasOwn(mapa, valor);
}

/** Perfil do membro (texto livre no contrato): rótulo conhecido ou o próprio código. */
export function rotuloPerfilMembro(perfil: string): string {
  return ehChave(rotuloPerfil, perfil) ? rotuloPerfil[perfil] : perfil;
}

/** Status do membro (texto livre no contrato) com o mapa `statusMembro`. */
export function SeloStatusMembro({ status }: { status: string }) {
  if (!ehChave(statusMembro, status)) return <SeloStatus tom="neutro">{status}</SeloStatus>;
  return <SeloStatus tom={statusMembro[status].tom}>{statusMembro[status].rotulo}</SeloStatus>;
}
