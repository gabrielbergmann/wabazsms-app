import { Link } from 'react-router';
import { useListarRecargasPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { RecargaPlataforma } from '@/compartilhado/api/gerado/modelos';
import { STATUS_RECARGA, statusRecarga } from '@/compartilhado/dominio/status-recarga';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { Aviso } from '@/compartilhado/ui/aviso';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeloStatusRecarga } from '@/compartilhado/ui/selo-status-recarga';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { CampoBuscaAdiada } from '../componentes/campo-busca-adiada';
import { FiltroPeriodo } from '../componentes/filtro-periodo';
import {
  esquemaFiltrosRecargas,
  parametrosRecargas,
  TAMANHO_PAGINA_PLATAFORMA,
} from '../esquemas/filtros';

const OPCOES_STATUS = STATUS_RECARGA.map((status) => ({
  valor: status,
  rotulo: statusRecarga[status].rotulo,
}));

const COLUNAS: ColunaTabela<RecargaPlataforma>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (r) => formatarDataHora(r.criadoEm) },
  {
    id: 'organizacao',
    titulo: 'Organização',
    celula: (r) => (
      <Link
        to={`/plataforma/organizacoes/${r.organizacaoId}`}
        className="font-mono text-[12.5px] underline"
      >
        {r.organizacaoId}
      </Link>
    ),
  },
  {
    id: 'valor',
    titulo: 'Valor',
    alinhamento: 'direita',
    celula: (r) => (
      <span className="num whitespace-nowrap">{formatarDinheiro(r.valorCentavos)}</span>
    ),
  },
  {
    id: 'pago',
    titulo: 'Pago',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (r) =>
      r.valorPagoCentavos === null ? (
        '—'
      ) : (
        <span className="num whitespace-nowrap">{formatarDinheiro(r.valorPagoCentavos)}</span>
      ),
  },
  { id: 'status', titulo: 'Status', celula: (r) => <SeloStatusRecarga status={r.status} /> },
  { id: 'adaptador', titulo: 'Meio', ocultarNoCelular: true, celula: (r) => r.adaptador },
  {
    id: 'confirmadaEm',
    titulo: 'Confirmada em',
    ocultarNoCelular: true,
    celula: (r) => (r.confirmadaEm === null ? '—' : formatarDataHora(r.confirmadaEm)),
  },
  {
    id: 'id',
    titulo: 'Id',
    ocultarNoCelular: true,
    celula: (r) => <span className="font-mono text-[12px] text-texto-2">{r.id}</span>,
  },
];

/**
 * `/plataforma/recargas` (RF30, ADR-006): organização, status e período na URL; `destaque`
 * (vindo da notificação `/admin/recargas/:id`) realça a linha ou, fora da página, avisa.
 */
export function PaginaRecargas() {
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosRecargas);
  const erroPeriodo = erroDoPeriodo(filtros.de, filtros.ate);
  const lista = useListarRecargasPlataforma(parametrosRecargas(filtros), {
    query: { enabled: erroPeriodo === undefined, meta: { erroTratadoNaTela: true } },
  });
  const destaque = filtros.destaque;
  const destaqueForaDaPagina =
    destaque !== '' &&
    lista.data !== undefined &&
    !lista.data.itens.some((recarga) => recarga.id === destaque);

  return (
    <>
      <CabecalhoPagina titulo="Recargas" descricao="Recargas Pix de todas as organizações." />
      {destaqueForaDaPagina && (
        <div className="mb-4">
          <Aviso tom="info">
            A recarga <span className="font-mono">{destaque}</span> não está nesta página da lista.
            Mude os filtros ou a página para encontrá-la.
          </Aviso>
        </div>
      )}
      <Cartao preenchido={false}>
        <BarraFiltros>
          <CampoBuscaAdiada
            rotulo="Organização (id)"
            valor={filtros.organizacaoId}
            placeholder="Id da organização"
            aoMudar={(valor) => {
              definirFiltros({ organizacaoId: valor });
            }}
          />
          <Selecao
            aria-label="Status"
            tamanho="sm"
            textoVazio="Todos os status"
            opcoes={OPCOES_STATUS}
            value={filtros.status}
            onChange={(evento) => {
              definirFiltros({
                status: esquemaFiltrosRecargas.shape.status.parse(evento.target.value),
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
            descricao="Corrija as datas do filtro para ver as recargas."
          />
        ) : lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Recargas da plataforma"
            colunas={COLUNAS}
            linhas={lista.data?.itens}
            chaveLinha={(r) => r.id}
            carregando={lista.isPending}
            linhaDestacada={(r) => r.id === destaque}
            vazio={<EstadoVazio titulo="Nenhuma recarga encontrada" descricao="Mude os filtros." />}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_PLATAFORMA,
              total: lista.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
          />
        )}
      </Cartao>
    </>
  );
}
