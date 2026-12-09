import { Eye, MoreHorizontal, PlusCircle, ReceiptText } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useListarPedidos } from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import { ListarPedidosNivel, type PedidoResumo } from '@/compartilhado/api/gerado/modelos';
import { nivel as configNivel } from '@/compartilhado/dominio/nivel';
import {
  juntarStatus,
  separarStatus,
  STATUS_PEDIDO,
  statusPedido,
} from '@/compartilhado/dominio/status-pedido';
import { useCopiar } from '@/compartilhado/hooks/use-copiar';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { MenuAcoes, type ItemMenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatusPedido } from '@/compartilhado/ui/selo-status-pedido';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { formatarTelefone } from '@/compartilhado/utilitarios/telefone';
import { FiltroCriadoPor } from '../componentes/filtro-criado-por';
import {
  esquemaFiltrosPedidos,
  FILTROS_VAZIOS,
  parametrosDaLista,
  TAMANHO_PAGINA_PEDIDOS,
  temFiltro,
} from '../esquemas/filtros-pedidos';

const OPCOES_STATUS = STATUS_PEDIDO.map((status) => ({
  valor: status,
  rotulo: statusPedido[status].rotulo,
}));
const OPCOES_NIVEL = Object.values(ListarPedidosNivel).map((valor) => ({
  valor,
  rotulo: configNivel[valor].rotulo,
}));

/**
 * `/pedidos` (RF24 a RF27): pedidos da organização, do mais novo para o mais antigo, com
 * filtros na URL; período inválido mostra o erro no campo e não chama a API.
 */
export function PaginaPedidos() {
  const navegar = useNavigate();
  const { podeNaApi } = usePermissao();
  const { copiar } = useCopiar();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosPedidos);
  const erroPeriodo = erroDoPeriodo(filtros.de, filtros.ate);
  const pedidos = useListarPedidos(parametrosDaLista(filtros), {
    query: { enabled: erroPeriodo === undefined, meta: { erroTratadoNaTela: true } },
  });

  async function copiarTexto(texto: string, mensagem: string) {
    const copiou = await copiar(texto);
    exibirToast(
      copiou
        ? { tom: 'sucesso', titulo: mensagem }
        : { tom: 'erro', titulo: 'Não foi possível copiar. Selecione e copie à mão.' },
    );
  }

  function itensDoMenu(pedido: PedidoResumo): ItemMenuAcoes[] {
    const itens: ItemMenuAcoes[] = [];
    const { numeroTelefone, codigoRecebido } = pedido;
    if (numeroTelefone !== null) {
      itens.push({
        rotulo: 'Copiar número',
        aoSelecionar: () => void copiarTexto(numeroTelefone, 'Número copiado'),
      });
    }
    if (codigoRecebido !== null) {
      itens.push({
        rotulo: 'Copiar código',
        aoSelecionar: () => void copiarTexto(codigoRecebido, 'Código copiado'),
      });
    }
    itens.push({
      rotulo: 'Ver detalhes',
      icone: <Eye aria-hidden="true" size={15} />,
      aoSelecionar: () => void navegar(`/pedidos/${pedido.id}`),
    });
    return itens;
  }

  const colunas: ColunaTabela<PedidoResumo>[] = [
    { id: 'criadoEm', titulo: 'Criado em', celula: (p) => formatarDataHora(p.criadoEm) },
    {
      id: 'numero',
      titulo: 'Número',
      celula: (p) =>
        p.numeroTelefone === null ? (
          '—'
        ) : (
          <span className="font-mono">{formatarTelefone(p.numeroTelefone)}</span>
        ),
    },
    { id: 'nivel', titulo: 'Nível', celula: (p) => configNivel[p.nivel].rotulo },
    { id: 'status', titulo: 'Status', celula: (p) => <SeloStatusPedido status={p.status} /> },
    {
      id: 'codigo',
      titulo: 'Código',
      celula: (p) =>
        p.codigoRecebido === null ? '—' : <span className="font-mono">{p.codigoRecebido}</span>,
    },
    {
      id: 'valor',
      titulo: 'Valor',
      alinhamento: 'direita',
      celula: (p) => formatarDinheiro(p.precoCentavos),
    },
    {
      id: 'criadoPor',
      titulo: 'Criado por',
      ocultarNoCelular: true,
      celula: (p) => p.criadoPor.nome,
    },
    {
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (p) => (
        // O menu abre num portal, mas os eventos do React sobem até a linha clicável.
        <span
          role="presentation"
          onClick={(evento) => {
            evento.stopPropagation();
          }}
          onKeyDown={(evento) => {
            evento.stopPropagation();
          }}
        >
          <MenuAcoes
            itens={itensDoMenu(p)}
            gatilho={
              <Botao
                variante="fantasma"
                tamanho="icone"
                aria-label={`Ações do pedido ${configNivel[p.nivel].rotulo} de ${formatarDataHora(p.criadoEm)}`}
              >
                <MoreHorizontal aria-hidden="true" size={16} />
              </Botao>
            }
          />
        </span>
      ),
    },
  ];

  const comFiltro = temFiltro(filtros);

  return (
    <>
      <CabecalhoPagina
        titulo="Meus pedidos"
        descricao="Histórico dos números comprados pela organização."
        acoes={
          podeNaApi('pedidos:criar') ? (
            <Link to="/pedidos/novo" className={classesBotao({ variante: 'primario' })}>
              <PlusCircle aria-hidden="true" size={15} />
              Comprar número
            </Link>
          ) : undefined
        }
      />
      <Cartao preenchido={false}>
        <BarraFiltros>
          <SeletorDropdown
            multiplo
            rotulo="Status"
            opcoes={OPCOES_STATUS}
            valor={separarStatus(filtros.status)}
            aoMudar={(valores) => {
              definirFiltros({ status: juntarStatus(separarStatus(valores.join(','))) });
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
          <CampoFormulario rotulo="De" className="flex-row flex-wrap items-center gap-2">
            <Entrada
              type="date"
              tamanho="sm"
              value={filtros.de}
              onChange={(evento) => {
                definirFiltros({ de: evento.target.value });
              }}
            />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Até"
            erro={erroPeriodo}
            className="flex-row flex-wrap items-center gap-2"
          >
            <Entrada
              type="date"
              tamanho="sm"
              value={filtros.ate}
              onChange={(evento) => {
                definirFiltros({ ate: evento.target.value });
              }}
            />
          </CampoFormulario>
          <FiltroCriadoPor
            valor={filtros.usuario}
            aoMudar={(usuario) => {
              definirFiltros({ usuario });
            }}
          />
        </BarraFiltros>
        {erroPeriodo !== undefined ? (
          <EstadoVazio
            titulo="Período inválido"
            descricao="Corrija as datas do filtro para ver os pedidos."
          />
        ) : pedidos.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={pedidos.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Pedidos da organização"
            colunas={colunas}
            linhas={pedidos.data?.itens}
            chaveLinha={(p) => p.id}
            carregando={pedidos.isPending}
            aoClicarLinha={(p) => void navegar(`/pedidos/${p.id}`)}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_PEDIDOS,
              total: pedidos.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
            vazio={
              <EstadoVazio
                icone={<ReceiptText size={18} />}
                titulo={comFiltro ? 'Nenhum pedido encontrado' : 'Nenhum pedido ainda'}
                acao={
                  comFiltro ? (
                    <Botao
                      onClick={() => {
                        definirFiltros(FILTROS_VAZIOS);
                      }}
                    >
                      Limpar filtros
                    </Botao>
                  ) : podeNaApi('pedidos:criar') ? (
                    <Link to="/pedidos/novo" className={classesBotao({ variante: 'primario' })}>
                      Comprar número
                    </Link>
                  ) : undefined
                }
              />
            }
          />
        )}
      </Cartao>
    </>
  );
}
