import { useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useObterLanding } from '@/compartilhado/api/gerado/hooks/landings/landings';
import { useDefinirTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraSalvar } from '@/compartilhado/ui/barra-salvar';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { Stepper } from '@/compartilhado/ui/stepper';
import { EtapaContato } from '../componentes/etapa-contato';
import { EtapaEmpresa } from '../componentes/etapa-empresa';
import { EtapaIdentidadeVisual } from '../componentes/etapa-identidade-visual';
import { EtapaInstitucional } from '../componentes/etapa-institucional';
import { EtapaLegal } from '../componentes/etapa-legal';
import { EtapaPreviaPublicacao } from '../componentes/etapa-previa-publicacao';
import { LandingNaoEncontrada, naoEncontrada } from '../componentes/landing-nao-encontrada';
import type { PropsEtapa } from '../componentes/formulario-etapa';
import { ETAPAS_LANDING, proximaEtapa, type EtapaLanding } from '../dominio/etapas-landing';
import { podeEditar } from '../dominio/regras-landing';
import { useBloqueioEdicao } from '../hooks/use-bloqueio-edicao';
import { useEtapasLanding } from '../hooks/use-etapas-landing';
import type { AcoesEtapa } from '../hooks/use-formulario-secao';
import { usePreviaLanding } from '../hooks/use-previa-landing';

const ROTULOS_ETAPAS = ETAPAS_LANDING.map((etapa) => etapa.rotulo);

const ETAPAS_FORMULARIO = {
  empresa: EtapaEmpresa,
  contato: EtapaContato,
  institucional: EtapaInstitucional,
  legal: EtapaLegal,
  identidade: EtapaIdentidadeVisual,
} as const satisfies Record<Exclude<EtapaLanding, 'publicacao'>, (props: PropsEtapa) => unknown>;

/**
 * `/landings/:idLanding/editar` (RF09 a RF24): seis etapas com a atual na URL; cada etapa
 * salva só a sua seção. Navegar com alteração não salva mostra a `BarraSalvar` (RF15);
 * retirada ou apagada vão para o detalhe (RF16).
 */
export function PaginaEditarLanding() {
  const { idLanding = '' } = useParams();
  const consulta = useObterLanding(idLanding, { query: { meta: { erroTratadoNaTela: true } } });
  const landing = consulta.data;
  const { etapa, indice, irPara } = useEtapasLanding();
  const { bloqueio, informarSujo } = useBloqueioEdicao();
  const editavel = landing !== undefined && podeEditar(landing.status);
  const previa = usePreviaLanding(idLanding, editavel && etapa === 'publicacao');
  const acoesEtapa = useRef<AcoesEtapa>(null);
  const [salvandoBloqueio, definirSalvandoBloqueio] = useState(false);
  useDefinirTituloRota(landing?.nome);

  if (consulta.isPending) {
    return (
      <>
        <CabecalhoPagina titulo="Editar landing page" />
        <Cartao>
          <Esqueleto linhas={8} rotulo="Carregando a landing page" />
        </Cartao>
      </>
    );
  }

  if (landing === undefined) {
    if (naoEncontrada(consulta.error)) return <LandingNaoEncontrada titulo="Editar landing page" />;
    return (
      <>
        <CabecalhoPagina titulo="Editar landing page" />
        <AvisoErroApi erro={consulta.error} />
      </>
    );
  }

  if (!editavel) return <Navigate to={`/landings/${landing.id}`} replace />;

  function aoConcluir() {
    const proxima = proximaEtapa(etapa);
    if (proxima !== undefined) irPara(proxima);
  }

  function descartarESeguir() {
    acoesEtapa.current?.descartar();
    if (bloqueio.state === 'blocked') bloqueio.proceed();
  }

  async function salvarESeguir() {
    definirSalvandoBloqueio(true);
    const salvou = (await acoesEtapa.current?.salvar()) ?? true;
    definirSalvandoBloqueio(false);
    if (bloqueio.state !== 'blocked') return;
    if (salvou) bloqueio.proceed();
    else bloqueio.reset();
  }

  const propsEtapa = { landing, informarSujo, aoConcluir, ref: acoesEtapa };
  const EtapaFormulario = etapa === 'publicacao' ? null : ETAPAS_FORMULARIO[etapa];

  return (
    <>
      <CabecalhoPagina
        titulo={landing.nome}
        descricao="Preencha as etapas e publique quando tudo estiver pronto. Cada etapa é salva separadamente."
        acoes={
          <Link to={`/landings/${landing.id}`} className={classesBotao()}>
            Ver landing page
          </Link>
        }
      />
      <Stepper
        rotulo="Etapas da landing page"
        etapas={ROTULOS_ETAPAS}
        atual={indice}
        aoSelecionar={(escolhida) => {
          const destino = ETAPAS_LANDING[escolhida];
          if (destino !== undefined) irPara(destino.id);
        }}
      />
      {EtapaFormulario === null ? (
        <EtapaPreviaPublicacao
          landing={landing}
          previa={previa}
          informarSujo={informarSujo}
          ref={acoesEtapa}
        />
      ) : (
        <EtapaFormulario key={etapa} {...propsEtapa} />
      )}
      <BarraSalvar
        visivel={bloqueio.state === 'blocked'}
        salvando={salvandoBloqueio}
        aoDescartar={descartarESeguir}
        aoSalvar={() => {
          void salvarESeguir();
        }}
      />
    </>
  );
}
