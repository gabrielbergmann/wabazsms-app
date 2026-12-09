import { Link } from 'react-router';
import { useListarLancamentosOrganizacaoPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { LancamentoPlataforma } from '@/compartilhado/api/gerado/modelos';
import { TIPOS_LANCAMENTO, tipoLancamento } from '@/compartilhado/dominio/tipo-lancamento';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro, formatarDinheiroComSinal } from '@/compartilhado/utilitarios/dinheiro';
import {
  esquemaFiltrosOrganizacao,
  parametrosExtrato,
  TAMANHO_PAGINA_PLATAFORMA,
  type FiltrosOrganizacao,
} from '../esquemas/filtros';
import { AvisoErroPlataforma } from './aviso-erro-plataforma';
import { FiltroPeriodo } from './filtro-periodo';

const OPCOES_TIPO = TIPOS_LANCAMENTO.map((tipo) => ({
  valor: tipo,
  rotulo: tipoLancamento[tipo].rotulo,
}));

/** Link do lançamento para o recurso de origem, quando a plataforma tem a tela. */
function Referencia({ lancamento }: { lancamento: LancamentoPlataforma }) {
  const { referencia } = lancamento;
  if (referencia.tipo === 'PEDIDO') {
    return (
      <Link to={`/plataforma/pedidos/${referencia.id}`} className="font-medium underline">
        {lancamento.descricao}
      </Link>
    );
  }
  return <span>{lancamento.descricao}</span>;
}

const COLUNAS: ColunaTabela<LancamentoPlataforma>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (l) => formatarDataHora(l.criadoEm) },
  {
    id: 'descricao',
    titulo: 'Descrição',
    celula: (l) => (
      <div className="flex flex-col">
        <Referencia lancamento={l} />
        {l.motivo !== null && (
          <span className="text-[12.5px] text-texto-2">Motivo: {l.motivo}</span>
        )}
      </div>
    ),
  },
  {
    id: 'tipo',
    titulo: 'Tipo',
    celula: (l) => (
      <SeloStatus tom={tipoLancamento[l.tipo].tom}>{tipoLancamento[l.tipo].rotulo}</SeloStatus>
    ),
  },
  {
    id: 'valor',
    titulo: 'Valor',
    alinhamento: 'direita',
    celula: (l) => (
      <span className="num whitespace-nowrap">
        {formatarDinheiroComSinal(l.efeitoDisponivelCentavos)}
      </span>
    ),
  },
  {
    id: 'saldoApos',
    titulo: 'Saldo após',
    alinhamento: 'direita',
    celula: (l) => (
      <span className="num whitespace-nowrap">
        {formatarDinheiro(l.saldoDisponivelAposCentavos)}
      </span>
    ),
  },
];

export interface PropsExtratoOrganizacao {
  idOrganizacao: string;
  filtros: FiltrosOrganizacao;
  definirFiltros: (parcial: Partial<FiltrosOrganizacao>) => void;
}

/** Aba "Extrato" do detalhe da organização (RF20): tipo e período na URL. */
export function ExtratoOrganizacao({
  idOrganizacao,
  filtros,
  definirFiltros,
}: PropsExtratoOrganizacao) {
  const erroPeriodo = erroDoPeriodo(filtros.de, filtros.ate);
  const lancamentos = useListarLancamentosOrganizacaoPlataforma(
    idOrganizacao,
    parametrosExtrato(filtros),
    { query: { enabled: erroPeriodo === undefined, meta: { erroTratadoNaTela: true } } },
  );

  return (
    <div className="rounded-cartao border border-borda bg-superficie">
      <BarraFiltros>
        <Selecao
          aria-label="Tipo"
          tamanho="sm"
          textoVazio="Todos os tipos"
          opcoes={OPCOES_TIPO}
          value={filtros.tipo}
          onChange={(evento) => {
            definirFiltros({
              tipo: esquemaFiltrosOrganizacao.shape.tipo.parse(evento.target.value),
            });
          }}
        />
        <FiltroPeriodo
          de={filtros.de}
          ate={filtros.ate}
          erro={erroPeriodo}
          aoMudar={definirFiltros}
        />
      </BarraFiltros>
      {erroPeriodo !== undefined ? (
        <EstadoVazio
          titulo="Período inválido"
          descricao="Corrija as datas do filtro para ver as movimentações."
        />
      ) : lancamentos.isError ? (
        <div className="p-[18px]">
          <AvisoErroPlataforma erro={lancamentos.error} />
        </div>
      ) : (
        <TabelaDados
          rotulo="Movimentações da carteira da organização"
          colunas={COLUNAS}
          linhas={lancamentos.data?.itens}
          chaveLinha={(l) => l.id}
          carregando={lancamentos.isPending}
          vazio={<EstadoVazio titulo="Nenhuma movimentação" descricao="Mude os filtros." />}
          paginacao={{
            pagina: filtros.pagina,
            tamanho: TAMANHO_PAGINA_PLATAFORMA,
            total: lancamentos.data?.total ?? 0,
            aoMudar: (pagina) => {
              definirFiltros({ pagina });
            },
          }}
        />
      )}
    </div>
  );
}
