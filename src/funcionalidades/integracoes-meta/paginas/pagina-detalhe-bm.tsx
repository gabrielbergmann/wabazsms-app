import { ArrowLeft, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  useObterBmMeta,
  useObterConfiguracaoMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { useDefinirTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { AvisoMetaDesativada } from '../componentes/aviso-meta-desativada';
import { AcoesWabas } from '../componentes/acoes-wabas';
import { BmSemWabas } from '../componentes/bm-sem-wabas';
import { AVISO_REAUTORIZAR, nomeDaBm } from '../componentes/cartao-bm';
import { TabelaNumerosWaba } from '../componentes/tabela-numeros-waba';
import { rotuloLimite, statusBm } from '../dominio/rotulos-meta';

/** 404 da BM, ou id que nem é UUID (a API responde 400 na validação do caminho). */
function naoEncontrada(erro: unknown): boolean {
  return erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
}

const linkVoltar = (
  <Link to="/integracoes/bms" className={classesBotao({ variante: 'secundario' })}>
    <ArrowLeft aria-hidden="true" size={15} />
    Voltar
  </Link>
);

/** `/integracoes/bms/:idBm` (RF14 a RF14c): dados da BM e, por WABA, os números; sem WABA, como criar. */
export function PaginaDetalheBm() {
  const { idBm = '' } = useParams();
  const { podeNaApi } = usePermissao();
  const configuracao = useObterConfiguracaoMeta({ query: { meta: { erroTratadoNaTela: true } } });
  const habilitado = configuracao.data?.habilitado === true;
  const consulta = useObterBmMeta(idBm, {
    query: { enabled: habilitado, meta: { erroTratadoNaTela: true } },
  });
  const bm = consulta.data;
  useDefinirTituloRota(bm === undefined ? undefined : nomeDaBm(bm));

  if (configuracao.isPending || (habilitado && consulta.isPending)) {
    return (
      <>
        <CabecalhoPagina titulo="Conta Meta" acoes={linkVoltar} />
        <Cartao>
          <Esqueleto linhas={6} rotulo="Carregando a conta Meta" />
        </Cartao>
      </>
    );
  }

  if (bm === undefined) {
    return (
      <>
        <CabecalhoPagina titulo="Conta Meta" acoes={linkVoltar} />
        {!habilitado && !configuracao.isError ? (
          <AvisoMetaDesativada />
        ) : naoEncontrada(consulta.error) ? (
          <Cartao>
            <EstadoVazio
              icone={<SearchX size={18} />}
              titulo="Conta Meta não encontrada"
              descricao="Ela não existe, foi desconectada ou é de outra organização."
              acao={
                <Link to="/integracoes/bms" className={classesBotao({ variante: 'primario' })}>
                  Voltar para a Gestão de BMs
                </Link>
              }
            />
          </Cartao>
        ) : (
          <AvisoErroApi erro={configuracao.error ?? consulta.error} />
        )}
      </>
    );
  }

  const selo = statusBm[bm.status];
  return (
    <>
      <CabecalhoPagina
        titulo={nomeDaBm(bm)}
        descricao={
          <SeloStatus tom={selo.tom} ponto>
            {selo.rotulo}
          </SeloStatus>
        }
        acoes={
          <>
            {bm.wabas.length > 0 && podeNaApi('meta:ler') && (
              <AcoesWabas bm={bm} nome={nomeDaBm(bm)} />
            )}
            {linkVoltar}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        {bm.status === 'EXIGE_REAUTORIZACAO' && <Aviso tom="alerta">{AVISO_REAUTORIZAR}</Aviso>}
        {bm.erroSincronizacao !== null && (
          <Aviso tom="erro" titulo="A última sincronização falhou">
            {bm.erroSincronizacao}
          </Aviso>
        )}
        <Cartao titulo="Dados da conta">
          <ListaChaveValor
            itens={[
              { chave: 'ID na Meta', valor: <span className="mono">{bm.metaBmId}</span> },
              { chave: 'Status', valor: selo.rotulo },
              { chave: 'Limite de mensagens', valor: rotuloLimite(bm.limiteMensagens) },
              {
                chave: 'Máximo de números',
                valor: bm.maxNumeros === null ? '—' : <span className="num">{bm.maxNumeros}</span>,
              },
              { chave: 'Conectada em', valor: formatarDataHora(bm.conectadaEm) },
              {
                chave: 'Última sincronização',
                valor:
                  bm.ultimaSincronizacaoEm === null
                    ? 'Ainda não sincronizada'
                    : formatarDataHora(bm.ultimaSincronizacaoEm),
              },
            ]}
          />
        </Cartao>
        {bm.wabas.length === 0 ? (
          <BmSemWabas bm={bm} podeSincronizar={podeNaApi('meta:ler')} />
        ) : (
          bm.wabas.map((waba) => <TabelaNumerosWaba key={waba.id} waba={waba} />)
        )}
      </div>
    </>
  );
}
