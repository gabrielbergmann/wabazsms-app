import { useSearchParams } from 'react-router';
import {
  ehEtapaLanding,
  ETAPA_INICIAL,
  indiceDaEtapa,
  type EtapaLanding,
} from '../dominio/etapas-landing';

/** Caminho da edição numa etapa (links das pendências, RF24). */
export function caminhoDaEtapa(idLanding: string, etapa: EtapaLanding): string {
  return `/landings/${idLanding}/editar?etapa=${etapa}`;
}

/**
 * Etapa atual da edição, guardada na URL (`?etapa=`, ADR-001): o link de cada pendência leva
 * direto à etapa e o botão voltar do navegador funciona. Valor ausente ou inválido: Empresa.
 */
export function useEtapasLanding() {
  const [parametros, definirParametros] = useSearchParams();
  const bruta = parametros.get('etapa');
  const etapa: EtapaLanding = ehEtapaLanding(bruta) ? bruta : ETAPA_INICIAL;

  function irPara(proxima: EtapaLanding) {
    definirParametros({ etapa: proxima });
  }

  return { etapa, indice: indiceDaEtapa(etapa), irPara };
}
