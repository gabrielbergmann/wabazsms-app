import { useNavigate } from 'react-router';
import { useListarOrganizacoesPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { OrganizacaoPlataformaResumo } from '@/compartilhado/api/gerado/modelos';
import { statusOrganizacao } from '@/compartilhado/dominio/organizacao';
import { useBuscaAdiada } from '@/compartilhado/hooks/use-busca-adiada';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarData } from '@/compartilhado/utilitarios/datas';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import {
  esquemaFiltrosOrganizacoes,
  parametrosOrganizacoes,
  TAMANHO_PAGINA_PLATAFORMA,
} from '../esquemas/filtros';

const OPCOES_STATUS = Object.entries(statusOrganizacao).map(([valor, config]) => ({
  valor,
  rotulo: config.rotulo,
}));

const COLUNAS: ColunaTabela<OrganizacaoPlataformaResumo>[] = [
  {
    id: 'nome',
    titulo: 'Organização',
    celula: (o) => (
      <div className="flex flex-col">
        <span className="font-medium">{o.nome}</span>
        <span className="text-[12.5px] text-texto-2">{o.emailContato}</span>
      </div>
    ),
  },
  {
    id: 'documento',
    titulo: 'Documento',
    ocultarNoCelular: true,
    celula: (o) => (
      <span className="num">
        {o.documento.tipo} {o.documento.numero}
      </span>
    ),
  },
  {
    id: 'status',
    titulo: 'Status',
    celula: (o) => (
      <SeloStatus tom={statusOrganizacao[o.status].tom}>
        {statusOrganizacao[o.status].rotulo}
      </SeloStatus>
    ),
  },
  {
    id: 'criadoEm',
    titulo: 'Criada em',
    ocultarNoCelular: true,
    celula: (o) => formatarData(o.criadoEm),
  },
];

/** `/plataforma/organizacoes` (RF19): busca e status na URL, paginação no servidor. */
export function PaginaOrganizacoes() {
  const navegar = useNavigate();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosOrganizacoes);
  const busca = useBuscaAdiada(filtros.busca, (valor) => {
    definirFiltros({ busca: valor });
  });
  const lista = useListarOrganizacoesPlataforma(parametrosOrganizacoes(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });

  return (
    <>
      <CabecalhoPagina titulo="Organizações" descricao="Todas as organizações da plataforma." />
      <Cartao preenchido={false}>
        <BarraFiltros
          busca={{
            valor: busca.texto,
            aoMudar: busca.mudar,
            rotulo: 'Buscar organização',
            placeholder: 'Nome, documento ou e-mail…',
          }}
        >
          <Selecao
            aria-label="Status"
            tamanho="sm"
            textoVazio="Todos os status"
            opcoes={OPCOES_STATUS}
            value={filtros.status}
            onChange={(evento) => {
              definirFiltros({
                status: esquemaFiltrosOrganizacoes.shape.status.parse(evento.target.value),
              });
            }}
          />
        </BarraFiltros>
        {lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Organizações"
            colunas={COLUNAS}
            linhas={lista.data?.itens}
            chaveLinha={(o) => o.id}
            carregando={lista.isPending}
            aoClicarLinha={(o) => {
              void navegar(`/plataforma/organizacoes/${o.id}`);
            }}
            vazio={
              <EstadoVazio
                titulo="Nenhuma organização encontrada"
                descricao="Mude a busca ou o filtro de status."
              />
            }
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
