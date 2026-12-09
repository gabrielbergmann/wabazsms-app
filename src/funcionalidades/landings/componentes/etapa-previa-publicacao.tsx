import { CheckCircle2, Monitor, RefreshCw, Smartphone } from 'lucide-react';
import { useState, type Ref } from 'react';
import { Link } from 'react-router';
import type { Landing, PreviaLanding } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { Carregando } from '@/compartilhado/ui/carregando';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Segmentado } from '@/compartilhado/ui/segmentado';
import type { AcoesEtapa } from '../hooks/use-formulario-secao';
import { AvisoSemGarantia } from './aviso-sem-garantia';
import { FormularioSlug } from './formulario-slug';
import { LinkEndereco } from './link-endereco';
import { ListaPendencias } from './lista-pendencias';
import { ModalPrazoLanding } from './modal-prazo-landing';

/** Largura da prévia em Mobile (RF22, "Fluxos" 4 da spec). */
export const LARGURA_PREVIA_MOBILE = 390;

type Dispositivo = 'desktop' | 'mobile';

const OPCOES_DISPOSITIVO = [
  { valor: 'desktop', rotulo: 'Desktop', icone: <Monitor aria-hidden="true" size={14} /> },
  { valor: 'mobile', rotulo: 'Mobile', icone: <Smartphone aria-hidden="true" size={14} /> },
] as const;

export interface EstadoPrevia {
  previa: PreviaLanding | null;
  pedir: () => void;
  carregando: boolean;
  erro: unknown;
}

export interface PropsEtapaPreviaPublicacao {
  landing: Landing;
  previa: EstadoPrevia;
  informarSujo: (sujo: boolean) => void;
  ref?: Ref<AcoesEtapa> | undefined;
}

/**
 * Etapa Prévia e publicação (RF12, RF21 a RF25): a página da API num `iframe` sem acesso ao
 * app (`sandbox` vazio), o endereço, o que falta preencher e "Publicar landing page".
 */
export function EtapaPreviaPublicacao({
  landing,
  previa,
  informarSujo,
  ref,
}: PropsEtapaPreviaPublicacao) {
  const [dispositivo, definirDispositivo] = useState<Dispositivo>('desktop');
  const [publicando, definirPublicando] = useState(false);
  const temPendencia = landing.pendencias.length > 0;
  const rascunho = landing.status === 'RASCUNHO';

  return (
    <div className="flex flex-col gap-4">
      <Cartao
        titulo="Prévia"
        subtitulo="A página como ela será publicada, com o que já foi salvo."
        acoes={
          <>
            <Segmentado
              rotulo="Largura da prévia"
              opcoes={OPCOES_DISPOSITIVO}
              valor={dispositivo}
              aoMudar={definirDispositivo}
            />
            <Botao
              tamanho="sm"
              carregando={previa.carregando}
              onClick={() => {
                previa.pedir();
              }}
            >
              <RefreshCw aria-hidden="true" size={14} />
              Atualizar prévia
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          {previa.previa !== null && (
            <LinkEndereco url={previa.previa.url} rotulo="Abrir em nova aba" />
          )}
          <AvisoErroApi erro={previa.erro} />
          {previa.carregando && previa.previa === null && (
            <Carregando rotulo="Gerando a prévia" mostrarRotulo />
          )}
          {previa.previa !== null && (
            <div className="flex justify-center rounded-cartao bg-superficie-3 p-3">
              <iframe
                title="Prévia da landing"
                src={previa.previa.url}
                sandbox=""
                referrerPolicy="no-referrer"
                loading="lazy"
                className="h-[640px] max-w-full rounded-pequeno border border-borda bg-superficie"
                style={{
                  width: dispositivo === 'mobile' ? `${LARGURA_PREVIA_MOBILE}px` : '100%',
                }}
              />
            </div>
          )}
        </div>
      </Cartao>

      <Cartao titulo="Endereço" subtitulo="Onde a página fica no ar.">
        <div className="flex flex-col gap-3">
          <FormularioSlug landing={landing} informarSujo={informarSujo} ref={ref} />
          {landing.url !== null && <LinkEndereco url={landing.url} />}
        </div>
      </Cartao>

      <Cartao titulo="Publicação">
        <div className="flex flex-col gap-4">
          {temPendencia ? (
            <ListaPendencias idLanding={landing.id} pendencias={landing.pendencias} />
          ) : (
            <p className="flex items-center gap-2 text-[13.5px]">
              <CheckCircle2 aria-hidden="true" size={16} className="text-destaque" />
              Tudo preenchido para publicar.
            </p>
          )}
          <AvisoSemGarantia />
          {rascunho ? (
            <div>
              <Botao
                variante="destaque"
                disabled={temPendencia}
                onClick={() => {
                  definirPublicando(true);
                }}
              >
                Publicar landing page
              </Botao>
            </div>
          ) : (
            <Aviso
              tom="info"
              acao={
                <Link to={`/landings/${landing.id}`} className={classesBotao({ tamanho: 'sm' })}>
                  Ver landing page
                </Link>
              }
            >
              Esta landing já foi publicada. As alterações salvas valem para a página no ar; para
              estender o prazo, renove no detalhe.
            </Aviso>
          )}
        </div>
      </Cartao>

      <ModalPrazoLanding
        idLanding={landing.id}
        modo="publicar"
        aberto={publicando}
        aoFechar={() => {
          definirPublicando(false);
        }}
      />
    </div>
  );
}
