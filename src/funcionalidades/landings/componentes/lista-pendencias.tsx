import { Link } from 'react-router';
import type { LandingPendenciasItem } from '@/compartilhado/api/gerado/modelos';
import { ETAPAS_LANDING, etapaDoCampo } from '../dominio/etapas-landing';
import { caminhoDaEtapa } from '../hooks/use-etapas-landing';

export interface PropsListaPendencias {
  idLanding: string;
  /** `pendencias` do detalhe ou `erros[]` do `LANDING_INCOMPLETA` (mesmo formato). */
  pendencias: readonly LandingPendenciasItem[];
  titulo?: string;
  /** Ao seguir um link (ex.: fechar o modal de publicação). */
  aoNavegar?: () => void;
}

function rotuloDaEtapa(campo: string): string | undefined {
  const etapa = etapaDoCampo(campo);
  return ETAPAS_LANDING.find((item) => item.id === etapa)?.rotulo;
}

/** RF24, RF28: o que falta para publicar, cada item com link para a etapa do campo. */
export function ListaPendencias({
  idLanding,
  pendencias,
  titulo = 'Falta preencher para publicar',
  aoNavegar,
}: PropsListaPendencias) {
  if (pendencias.length === 0) return null;
  return (
    <section aria-label={titulo} className="flex flex-col gap-2">
      <h3 className="text-[13.5px] font-semibold">{titulo}</h3>
      <ul className="flex flex-col gap-1.5">
        {pendencias.map((pendencia) => {
          const etapa = etapaDoCampo(pendencia.campo);
          return (
            <li
              key={pendencia.campo}
              className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]"
            >
              <span>{pendencia.mensagem}</span>
              {etapa !== undefined && (
                <Link
                  to={caminhoDaEtapa(idLanding, etapa)}
                  onClick={aoNavegar}
                  className="font-medium text-destaque underline-offset-2 hover:underline"
                >
                  Ir para {rotuloDaEtapa(pendencia.campo)}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
