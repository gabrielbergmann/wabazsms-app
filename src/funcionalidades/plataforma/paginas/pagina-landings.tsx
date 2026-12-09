import { useNavigate } from 'react-router';
import { useListarLandingsPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { LandingPlataformaResumo } from '@/compartilhado/api/gerado/modelos';
import { STATUS_LANDING, statusLanding } from '@/compartilhado/dominio/status-landing';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Selecao } from '@/compartilhado/ui/selecao';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { CampoBuscaAdiada } from '../componentes/campo-busca-adiada';
import { SeloStatusLanding } from '@/compartilhado/ui/selo-status-landing';
import {
  esquemaFiltrosLandings,
  parametrosLandings,
  TAMANHO_PAGINA_PLATAFORMA,
} from '../esquemas/filtros';

const OPCOES_STATUS = STATUS_LANDING.map((status) => ({
  valor: status,
  rotulo: statusLanding[status].rotulo,
}));

const COLUNAS: ColunaTabela<LandingPlataformaResumo>[] = [
  {
    id: 'nome',
    titulo: 'Landing',
    celula: (l) => (
      <div className="flex flex-col">
        <span className="font-medium">{l.nome}</span>
        <span className="font-mono text-[12px] text-texto-2">{l.slug ?? 'sem endereço'}</span>
      </div>
    ),
  },
  { id: 'status', titulo: 'Status', celula: (l) => <SeloStatusLanding status={l.status} /> },
  {
    id: 'organizacao',
    titulo: 'Organização (id)',
    ocultarNoCelular: true,
    celula: (l) => <span className="font-mono text-[12px] text-texto-2">{l.organizacaoId}</span>,
  },
  {
    id: 'venceEm',
    titulo: 'Vence em',
    ocultarNoCelular: true,
    celula: (l) => (l.venceEm === null ? '—' : formatarDataHora(l.venceEm)),
  },
  {
    id: 'atualizadoEm',
    titulo: 'Atualizada em',
    ocultarNoCelular: true,
    celula: (l) => formatarDataHora(l.atualizadoEm),
  },
];

/** `/plataforma/landings` (RF31): organização, status e slug na URL. */
export function PaginaLandings() {
  const navegar = useNavigate();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosLandings);
  const lista = useListarLandingsPlataforma(parametrosLandings(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });

  return (
    <>
      <CabecalhoPagina titulo="Landings" descricao="Landings de todas as organizações." />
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
                status: esquemaFiltrosLandings.shape.status.parse(evento.target.value),
              });
            }}
          />
          <CampoBuscaAdiada
            rotulo="Slug"
            valor={filtros.slug}
            placeholder="endereco-da-landing"
            aoMudar={(valor) => {
              definirFiltros({ slug: valor });
            }}
          />
        </BarraFiltros>
        {lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Landings da plataforma"
            colunas={COLUNAS}
            linhas={lista.data?.itens}
            chaveLinha={(l) => l.id}
            carregando={lista.isPending}
            aoClicarLinha={(l) => {
              void navegar(`/plataforma/landings/${l.id}`);
            }}
            vazio={<EstadoVazio titulo="Nenhuma landing encontrada" descricao="Mude os filtros." />}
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
