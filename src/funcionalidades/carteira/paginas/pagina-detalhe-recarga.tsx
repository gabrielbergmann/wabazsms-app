import { ArrowLeft, SearchX } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useObterRecarga } from '@/compartilhado/api/gerado/hooks/recargas/recargas';
import { statusRecarga, type StatusRecarga } from '@/compartilhado/dominio/status-recarga';
import { useContagemRegressiva } from '@/compartilhado/hooks/use-contagem-regressiva';
import { useDefinirTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { SeloStatusRecarga } from '@/compartilhado/ui/selo-status-recarga';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { DadosRecarga } from '../componentes/dados-recarga';
import { PagamentoPix } from '../componentes/pagamento-pix';
import { SituacaoRecarga } from '../componentes/situacao-recarga';

export const TEXTO_PIX_SIMULADO = 'Pix simulado (ambiente de teste)';
export const TEXTO_PIX_INDISPONIVEL =
  'O Pix desta recarga ainda não está disponível. Atualize a página em instantes.';

/** 404 da recarga, ou id que nem é UUID (a API responde 400 na validação do caminho). */
function naoEncontrada(erro: unknown): boolean {
  return erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
}

const linkVoltar = (
  <Link to="/carteira" className={classesBotao({ variante: 'secundario' })}>
    <ArrowLeft aria-hidden="true" size={15} />
    Voltar
  </Link>
);

/**
 * `/carteira/recargas/:idRecarga` (RF12 a RF19): acompanha o Pix. A confirmação chega pelo
 * SSE `carteira.atualizada`, que invalida `/v1/recargas` (RF04, RF15). Quando o prazo acaba
 * com a recarga pendente, a tela já mostra o Pix como expirado e relê a recarga uma única vez
 * (ADR-004). O Copia e Cola nunca vai para o título nem para a trilha (RNF04).
 */
export function PaginaDetalheRecarga() {
  const { idRecarga = '' } = useParams();
  const consulta = useObterRecarga(idRecarga, { query: { meta: { erroTratadoNaTela: true } } });
  const recarga = consulta.data;
  const pendente = recarga?.status === 'PENDENTE';
  const contagem = useContagemRegressiva(pendente ? recarga.expiraEm : null);
  const expirouPeloRelogio = pendente && recarga.expiraEm !== null && contagem.terminou;
  const titulo =
    recarga === undefined ? undefined : `Recarga de ${formatarDinheiro(recarga.valorCentavos)}`;
  useDefinirTituloRota(titulo);

  // Uma única releitura quando o relógio chega ao prazo com a recarga pendente (RF16).
  const { refetch } = consulta;
  const releuAoExpirar = useRef(false);
  useEffect(() => {
    if (!expirouPeloRelogio || releuAoExpirar.current) return;
    releuAoExpirar.current = true;
    void refetch();
  }, [expirouPeloRelogio, refetch]);

  if (consulta.isPending) {
    return (
      <>
        <CabecalhoPagina titulo="Detalhe da recarga" acoes={linkVoltar} />
        <Cartao>
          <Esqueleto linhas={6} rotulo="Carregando a recarga" />
        </Cartao>
      </>
    );
  }

  if (recarga === undefined) {
    return (
      <>
        <CabecalhoPagina titulo="Detalhe da recarga" acoes={linkVoltar} />
        <Cartao>
          {naoEncontrada(consulta.error) ? (
            <EstadoVazio
              icone={<SearchX size={18} />}
              titulo="Recarga não encontrada"
              descricao="Ela não existe ou é de outra organização."
              acao={
                <Link to="/carteira" className={classesBotao({ variante: 'primario' })}>
                  Voltar para a carteira
                </Link>
              }
            />
          ) : (
            <AvisoErroApi erro={consulta.error} />
          )}
        </Cartao>
      </>
    );
  }

  const status: StatusRecarga = expirouPeloRelogio ? 'EXPIRADA' : recarga.status;
  const mostrarPix = status === 'PENDENTE';

  return (
    <>
      <CabecalhoPagina
        titulo={titulo ?? 'Detalhe da recarga'}
        descricao={
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <SeloStatusRecarga status={status} />
            {recarga.simulavel && <SeloStatus tom="info">{TEXTO_PIX_SIMULADO}</SeloStatus>}
          </span>
        }
        acoes={linkVoltar}
      />
      {/* Anuncia a troca de status (RNF02) sem repetir o texto do aviso. */}
      <p className="sr-only" aria-live="polite">
        {`Status da recarga: ${statusRecarga[status].rotulo}`}
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-4 max-[1101px]:grid-cols-1">
        <div className="flex flex-col gap-4">
          <SituacaoRecarga recarga={recarga} status={status} />
          {mostrarPix &&
            (recarga.pix === null ? (
              <Aviso tom="info">{TEXTO_PIX_INDISPONIVEL}</Aviso>
            ) : (
              <PagamentoPix recarga={recarga} pix={recarga.pix} contagem={contagem} />
            ))}
        </div>
        <DadosRecarga recarga={recarga} />
      </div>
    </>
  );
}
