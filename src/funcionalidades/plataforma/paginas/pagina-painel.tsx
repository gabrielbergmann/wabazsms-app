import { Banknote, Coins, Percent, TrendingUp } from 'lucide-react';
import { Link } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useObterPainelPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { PainelPlataformaProvedoresItem } from '@/compartilhado/api/gerado/modelos';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { Aviso } from '@/compartilhado/ui/aviso';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import {
  formatarDuracao,
  formatarPontosBase,
  formatarQuantidade,
} from '@/compartilhado/utilitarios/numeros';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { FiltroPeriodo } from '../componentes/filtro-periodo';
import { esquemaFiltrosPainel, parametrosDoPainel, periodoDoPainel } from '../esquemas/filtros';

/** Período recusado pela API: o `detail` vai para o filtro (RF09). */
export const CODIGO_PERIODO_INVALIDO = 'PLATAFORMA_PERIODO_INVALIDO';

/** Valor que sai da receita, escrito com o sinal de menos (nunca só pela cor). */
function negativo(centavos: number): string {
  return centavos === 0 ? formatarDinheiro(0) : `− ${formatarDinheiro(centavos)}`;
}

const COLUNAS_PROVEDORES: ColunaTabela<PainelPlataformaProvedoresItem>[] = [
  { id: 'nome', titulo: 'Provedor', celula: (p) => <span className="font-medium">{p.nome}</span> },
  {
    id: 'situacao',
    titulo: 'Situação',
    celula: (p) =>
      p.foraDoRoteamentoAte !== null ? (
        <SeloStatus tom="alerta">
          Fora do roteamento até {formatarDataHora(p.foraDoRoteamentoAte)}
        </SeloStatus>
      ) : p.ativo ? (
        <SeloStatus tom="sucesso" ponto>
          Ativo
        </SeloStatus>
      ) : (
        <SeloStatus tom="neutro">Inativo</SeloStatus>
      ),
  },
  {
    id: 'tentativas',
    titulo: 'Tentativas',
    alinhamento: 'direita',
    celula: (p) => <span className="num">{formatarQuantidade(p.tentativas)}</span>,
  },
  {
    id: 'sucessos',
    titulo: 'Sucessos',
    alinhamento: 'direita',
    celula: (p) => <span className="num">{formatarQuantidade(p.sucessos)}</span>,
  },
  {
    id: 'taxa',
    titulo: 'Taxa de entrega',
    alinhamento: 'direita',
    celula: (p) => <span className="num">{formatarPontosBase(p.taxaEntregaBps)}</span>,
  },
  {
    id: 'tempo',
    titulo: 'Tempo até o código',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (p) =>
      p.tempoMedioAteCodigoSegundos === null ? '—' : formatarDuracao(p.tempoMedioAteCodigoSegundos),
  },
  {
    id: 'custo',
    titulo: 'Custo',
    alinhamento: 'direita',
    celula: (p) => <span className="num">{formatarDinheiro(p.custoCentavos)}</span>,
  },
  {
    id: 'saldo',
    titulo: 'Saldo',
    alinhamento: 'direita',
    celula: (p) =>
      p.saldoCentavos === null ? (
        <span className="text-texto-2">Sem leitura</span>
      ) : (
        <div className="flex flex-col items-end">
          <span className="num">{formatarDinheiro(p.saldoCentavos)}</span>
          {p.saldoAtualizadoEm !== null && (
            <span className="text-[12.5px] text-texto-2">
              lido em {formatarDataHora(p.saldoAtualizadoEm)}
            </span>
          )}
        </div>
      ),
  },
];

/**
 * `/plataforma` (RF06 a RF09, ADR-007): números do período (padrão: últimos 30 dias em São
 * Paulo), composição da receita, pedidos por situação, recargas e provedores. Sem gráfico.
 */
export function PaginaPainel() {
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosPainel);
  const periodo = periodoDoPainel(filtros);
  const erroLocal = erroDoPeriodo(periodo.de, periodo.ate);
  const painel = useObterPainelPlataforma(parametrosDoPainel(periodo), {
    query: { enabled: erroLocal === undefined, meta: { erroTratadoNaTela: true } },
  });
  const erroPeriodoApi =
    painel.error instanceof ErroApi && painel.error.codigo === CODIGO_PERIODO_INVALIDO
      ? painel.error.detail
      : undefined;
  const erroPeriodo = erroLocal ?? erroPeriodoApi;

  return (
    <>
      <CabecalhoPagina
        titulo="Painel da plataforma"
        descricao="Receita, margem, pedidos, recargas e provedores no período."
      />
      <Cartao preenchido={false} className="mb-4">
        <BarraFiltros>
          <FiltroPeriodo
            de={periodo.de}
            ate={periodo.ate}
            erro={erroPeriodo}
            aoMudar={definirFiltros}
          />
        </BarraFiltros>
      </Cartao>
      {erroPeriodo !== undefined ? (
        <Cartao>
          <EstadoVazio
            titulo="Período inválido"
            descricao="Corrija as datas do filtro para ver os números do painel."
          />
        </Cartao>
      ) : painel.isPending ? (
        <Cartao>
          <Esqueleto linhas={8} rotulo="Carregando o painel" />
        </Cartao>
      ) : painel.isError ? (
        <AvisoErroPlataforma erro={painel.error} />
      ) : (
        <div className="flex flex-col gap-4">
          {painel.data.cotacaoDolar.desatualizada && (
            <Aviso
              tom="alerta"
              acao={
                <Link to="/plataforma/precos" className="font-medium underline">
                  Atualizar a cotação
                </Link>
              }
            >
              A cotação do dólar está desatualizada.
            </Aviso>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CartaoMetrica
              rotulo="Receita líquida"
              icone={<TrendingUp size={16} />}
              valor={formatarDinheiro(painel.data.financeiro.receitaLiquidaCentavos)}
            />
            <CartaoMetrica
              rotulo="Margem"
              icone={<Percent size={16} />}
              valor={formatarDinheiro(painel.data.financeiro.margemCentavos)}
              detalhe={`${formatarPontosBase(painel.data.financeiro.margemBps)} da receita de pedidos`}
            />
            <CartaoMetrica
              rotulo="Custo dos provedores"
              icone={<Coins size={16} />}
              valor={formatarDinheiro(painel.data.financeiro.custoProvedoresCentavos)}
            />
            <CartaoMetrica
              rotulo="Recargas confirmadas"
              icone={<Banknote size={16} />}
              valor={formatarDinheiro(painel.data.recargas.valorCentavos)}
              detalhe={`${formatarQuantidade(painel.data.recargas.quantidade)} recargas`}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Cartao titulo="Composição da receita">
              <ResumoValores
                linhas={[
                  {
                    rotulo: 'Receita de pedidos',
                    valor: formatarDinheiro(painel.data.financeiro.receitaPedidosCentavos),
                  },
                  {
                    rotulo: 'Receita de landings',
                    valor: formatarDinheiro(painel.data.financeiro.receitaLandingsCentavos),
                  },
                  { rotulo: 'Estornos', valor: negativo(painel.data.financeiro.estornosCentavos) },
                ]}
                total={{
                  rotulo: 'Receita líquida',
                  valor: formatarDinheiro(painel.data.financeiro.receitaLiquidaCentavos),
                }}
              />
              <ListaChaveValor
                className="mt-4"
                itens={[
                  {
                    chave: 'Ajustes a crédito',
                    valor: formatarDinheiro(painel.data.financeiro.ajustesCreditoCentavos),
                  },
                  {
                    chave: 'Ajustes a débito',
                    valor: formatarDinheiro(painel.data.financeiro.ajustesDebitoCentavos),
                  },
                ]}
              />
            </Cartao>
            <Cartao titulo="Pedidos">
              <ListaChaveValor
                itens={[
                  { chave: 'Total', valor: formatarQuantidade(painel.data.pedidos.total) },
                  {
                    chave: 'Concluídos',
                    valor: formatarQuantidade(painel.data.pedidos.concluidos),
                  },
                  { chave: 'Expirados', valor: formatarQuantidade(painel.data.pedidos.expirados) },
                  {
                    chave: 'Cancelados',
                    valor: formatarQuantidade(painel.data.pedidos.cancelados),
                  },
                  {
                    chave: 'Em andamento',
                    valor: formatarQuantidade(painel.data.pedidos.emAndamento),
                  },
                ]}
              />
            </Cartao>
          </div>
          <Cartao titulo="Provedores" preenchido={false}>
            <TabelaDados
              rotulo="Provedores no período"
              colunas={COLUNAS_PROVEDORES}
              linhas={painel.data.provedores}
              chaveLinha={(p) => p.identificador}
            />
          </Cartao>
        </div>
      )}
    </>
  );
}
