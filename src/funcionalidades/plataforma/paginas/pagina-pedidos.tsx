import { useNavigate } from 'react-router';
import { useListarPedidosPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { PedidoPlataformaResumo } from '@/compartilhado/api/gerado/modelos';
import { NIVEIS, nivel } from '@/compartilhado/dominio/nivel';
import { STATUS_PEDIDO, statusPedido } from '@/compartilhado/dominio/status-pedido';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeloStatusPedido } from '@/compartilhado/ui/selo-status-pedido';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { CampoBuscaAdiada } from '../componentes/campo-busca-adiada';
import { FiltroPeriodo } from '../componentes/filtro-periodo';
import {
  esquemaFiltrosPedidos,
  parametrosPedidos,
  TAMANHO_PAGINA_PLATAFORMA,
} from '../esquemas/filtros';

const OPCOES_STATUS = STATUS_PEDIDO.map((status) => ({
  valor: status,
  rotulo: statusPedido[status].rotulo,
}));
const OPCOES_NIVEL = NIVEIS.map((n) => ({ valor: n, rotulo: nivel[n].rotulo }));

function Dinheiro({ centavos }: { centavos: number }) {
  return <span className="num whitespace-nowrap">{formatarDinheiro(centavos)}</span>;
}

const COLUNAS: ColunaTabela<PedidoPlataformaResumo>[] = [
  {
    id: 'organizacao',
    titulo: 'Organização',
    celula: (p) => <span className="font-medium">{p.organizacao.nome}</span>,
  },
  { id: 'nivel', titulo: 'Nível', celula: (p) => nivel[p.nivel].rotulo },
  { id: 'status', titulo: 'Status', celula: (p) => <SeloStatusPedido status={p.status} /> },
  {
    id: 'preco',
    titulo: 'Preço',
    alinhamento: 'direita',
    celula: (p) => <Dinheiro centavos={p.precoCentavos} />,
  },
  {
    id: 'capturado',
    titulo: 'Capturado',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (p) => <Dinheiro centavos={p.valorCapturadoCentavos} />,
  },
  {
    id: 'estornado',
    titulo: 'Estornado',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (p) => <Dinheiro centavos={p.estornadoCentavos} />,
  },
  {
    id: 'custo',
    titulo: 'Custo',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (p) => <Dinheiro centavos={p.custoCentavos} />,
  },
  {
    id: 'margem',
    titulo: 'Margem',
    alinhamento: 'direita',
    celula: (p) => <Dinheiro centavos={p.margemCentavos} />,
  },
  {
    id: 'provedor',
    titulo: 'Provedor final',
    ocultarNoCelular: true,
    celula: (p) => p.provedorFinal?.nome ?? '—',
  },
  {
    id: 'tentativas',
    titulo: 'Tentativas',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (p) => <span className="num">{p.tentativas}</span>,
  },
  {
    id: 'datas',
    titulo: 'Criado e finalizado',
    ocultarNoCelular: true,
    celula: (p) => (
      <div className="flex flex-col">
        <span>{formatarDataHora(p.criadoEm)}</span>
        <span className="text-[12.5px] text-texto-2">
          {p.finalizadoEm === null ? 'Em andamento' : formatarDataHora(p.finalizadoEm)}
        </span>
      </div>
    ),
  },
];

/**
 * `/plataforma/pedidos` (RF26): organização, status, nível e período na URL. O contrato não
 * filtra por provedor (ADR-012 da 010 da API).
 */
export function PaginaPedidos() {
  const navegar = useNavigate();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosPedidos);
  const erroPeriodo = erroDoPeriodo(filtros.de, filtros.ate);
  const lista = useListarPedidosPlataforma(parametrosPedidos(filtros), {
    query: { enabled: erroPeriodo === undefined, meta: { erroTratadoNaTela: true } },
  });

  return (
    <>
      <CabecalhoPagina titulo="Pedidos" descricao="Pedidos de todas as organizações." />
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
                status: esquemaFiltrosPedidos.shape.status.parse(evento.target.value),
              });
            }}
          />
          <Selecao
            aria-label="Nível"
            tamanho="sm"
            textoVazio="Todos os níveis"
            opcoes={OPCOES_NIVEL}
            value={filtros.nivel}
            onChange={(evento) => {
              definirFiltros({
                nivel: esquemaFiltrosPedidos.shape.nivel.parse(evento.target.value),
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
            descricao="Corrija as datas do filtro para ver os pedidos."
          />
        ) : lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Pedidos da plataforma"
            colunas={COLUNAS}
            linhas={lista.data?.itens}
            chaveLinha={(p) => p.id}
            carregando={lista.isPending}
            aoClicarLinha={(p) => {
              void navegar(`/plataforma/pedidos/${p.id}`);
            }}
            vazio={<EstadoVazio titulo="Nenhum pedido encontrado" descricao="Mude os filtros." />}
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
