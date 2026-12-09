import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useObterPedidoPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { PedidoPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import { nivel } from '@/compartilhado/dominio/nivel';
import { tipoLancamento } from '@/compartilhado/dominio/tipo-lancamento';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { LinhaDoTempo } from '@/compartilhado/ui/linha-do-tempo';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { SeloStatusPedido } from '@/compartilhado/ui/selo-status-pedido';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro, formatarDinheiroComSinal } from '@/compartilhado/utilitarios/dinheiro';
import { formatarMoedaEstrangeira } from '@/compartilhado/utilitarios/numeros';
import { DetalheIndisponivel, LinkVoltar } from '../componentes/estado-nao-encontrado';
import { estornavelCentavos, ModalEstorno } from '../componentes/modal-estorno';
import { usePermissaoPlataforma } from '../hooks/use-permissao-plataforma';

type Tentativa = PedidoPlataformaDetalhe['historicoTentativas'][number];
type Lancamento = PedidoPlataformaDetalhe['lancamentos'][number];

/** Custo da tentativa em reais (cotação gravada) ou na moeda do provedor. */
function custoTentativa(t: Tentativa): string {
  if (t.custoBrlCentavos !== null) return formatarDinheiro(t.custoBrlCentavos);
  if (t.custoCentavos !== null) return formatarMoedaEstrangeira(t.custoCentavos, t.custoMoeda);
  return '—';
}

const COLUNAS_TENTATIVAS: ColunaTabela<Tentativa>[] = [
  { id: 'ordem', titulo: 'Nº', celula: (t) => <span className="num">{t.ordem}</span> },
  { id: 'provedor', titulo: 'Provedor', celula: (t) => t.provedor },
  {
    id: 'status',
    titulo: 'Situação',
    celula: (t) => (
      <div className="flex flex-col items-start gap-0.5">
        <SeloStatus tom={t.recebeuCodigo ? 'sucesso' : 'neutro'}>
          {t.recebeuCodigo ? 'Código recebido' : t.status}
        </SeloStatus>
        {(t.motivoFalha ?? t.motivoEncerramento) !== null && (
          <span className="text-[12.5px] text-texto-2">
            {t.motivoFalha ?? t.motivoEncerramento}
          </span>
        )}
      </div>
    ),
  },
  {
    id: 'numero',
    titulo: 'Número',
    ocultarNoCelular: true,
    celula: (t) =>
      t.numeroTelefone === null
        ? '—'
        : `${t.numeroTelefone}${t.operadora === null ? '' : ` (${t.operadora})`}`,
  },
  {
    id: 'custo',
    titulo: 'Custo',
    alinhamento: 'direita',
    celula: (t) => <span className="num whitespace-nowrap">{custoTentativa(t)}</span>,
  },
  {
    id: 'datas',
    titulo: 'Início e fim',
    ocultarNoCelular: true,
    celula: (t) => (
      <div className="flex flex-col">
        <span>{formatarDataHora(t.criadoEm)}</span>
        <span className="text-[12.5px] text-texto-2">
          {t.finalizadaEm === null ? 'Em andamento' : formatarDataHora(t.finalizadaEm)}
        </span>
      </div>
    ),
  },
];

const COLUNAS_LANCAMENTOS: ColunaTabela<Lancamento>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (l) => formatarDataHora(l.criadoEm) },
  {
    id: 'tipo',
    titulo: 'Tipo',
    celula: (l) => (
      <SeloStatus tom={tipoLancamento[l.tipo].tom}>{tipoLancamento[l.tipo].rotulo}</SeloStatus>
    ),
  },
  {
    id: 'descricao',
    titulo: 'Descrição',
    celula: (l) => (
      <div className="flex flex-col">
        <span>{l.descricao}</span>
        {l.motivo !== null && (
          <span className="text-[12.5px] text-texto-2">Motivo: {l.motivo}</span>
        )}
      </div>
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
];

/**
 * `/plataforma/pedidos/:idPedido` (RF27 a RF29): dados, valores, tentativas e lançamentos,
 * sem código nem texto de SMS (a API não devolve); "Estornar" para quem tem
 * `plataforma:financeiro` enquanto o capturado passar do estornado.
 */
export function PaginaPedido() {
  const { idPedido = '' } = useParams();
  const { financeiro } = usePermissaoPlataforma();
  const [estornando, definirEstornando] = useState(false);
  const detalhe = useObterPedidoPlataforma(idPedido, {
    query: { meta: { erroTratadoNaTela: true }, retry: false },
  });

  if (detalhe.data === undefined) {
    return (
      <DetalheIndisponivel
        titulo="Pedido"
        voltarPara="/plataforma/pedidos"
        rotuloVoltar="Voltar para pedidos"
        carregando={detalhe.isPending}
        erro={detalhe.error}
      />
    );
  }

  const pedido = detalhe.data;
  const podeEstornar = financeiro && estornavelCentavos(pedido) > 0;

  return (
    <>
      <CabecalhoPagina
        titulo={`Pedido ${nivel[pedido.nivel].rotulo}`}
        descricao={<SeloStatusPedido status={pedido.status} />}
        acoes={
          <>
            <LinkVoltar para="/plataforma/pedidos" />
            {podeEstornar && (
              <Botao
                variante="primario"
                onClick={() => {
                  definirEstornando(true);
                }}
              >
                Estornar
              </Botao>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Cartao titulo="Dados do pedido">
            <ListaChaveValor
              itens={[
                {
                  chave: 'Id',
                  valor: <span className="font-mono text-[12.5px]">{pedido.id}</span>,
                },
                {
                  chave: 'Organização',
                  valor: (
                    <Link
                      to={`/plataforma/organizacoes/${pedido.organizacao.id}`}
                      className="font-medium underline"
                    >
                      {pedido.organizacao.nome}
                    </Link>
                  ),
                },
                { chave: 'Criado por', valor: pedido.criadoPor.nome },
                { chave: 'Origem', valor: pedido.origem },
                { chave: 'Número', valor: pedido.numeroTelefone ?? '—' },
                { chave: 'Provedor final', valor: pedido.provedorFinal?.nome ?? '—' },
                {
                  chave: 'Tentativas',
                  valor: `${pedido.tentativaAtual} de ${pedido.tentativasMaximas}`,
                },
                ...(pedido.motivoCancelamento !== null
                  ? [{ chave: 'Motivo do cancelamento', valor: pedido.motivoCancelamento }]
                  : []),
                { chave: 'Criado em', valor: formatarDataHora(pedido.criadoEm) },
                {
                  chave: 'Código recebido em',
                  valor:
                    pedido.codigoRecebidoEm === null
                      ? '—'
                      : formatarDataHora(pedido.codigoRecebidoEm),
                },
                {
                  chave: 'Finalizado em',
                  valor: pedido.finalizadoEm === null ? '—' : formatarDataHora(pedido.finalizadoEm),
                },
              ]}
            />
          </Cartao>
          <Cartao titulo="Valores">
            <ResumoValores
              linhas={[
                { rotulo: 'Preço', valor: formatarDinheiro(pedido.precoCentavos) },
                { rotulo: 'Capturado', valor: formatarDinheiro(pedido.valorCapturadoCentavos) },
                { rotulo: 'Estornado', valor: formatarDinheiro(pedido.estornadoCentavos) },
                { rotulo: 'Custo dos provedores', valor: formatarDinheiro(pedido.custoCentavos) },
              ]}
              total={{ rotulo: 'Margem', valor: formatarDinheiro(pedido.margemCentavos) }}
            />
          </Cartao>
        </div>
        {pedido.linhaDoTempo.length > 0 && (
          <Cartao titulo="Linha do tempo">
            <LinhaDoTempo
              rotulo="Linha do tempo do pedido"
              itens={pedido.linhaDoTempo.map((evento, indice) => ({
                id: `${evento.tipo}-${indice}`,
                titulo: evento.descricao,
                horario: formatarDataHora(evento.ocorridoEm),
                estado: 'concluida',
              }))}
            />
          </Cartao>
        )}
        <Cartao titulo="Tentativas nos provedores" preenchido={false}>
          <TabelaDados
            rotulo="Tentativas do pedido"
            colunas={COLUNAS_TENTATIVAS}
            linhas={pedido.historicoTentativas}
            chaveLinha={(t) => t.id}
          />
        </Cartao>
        <Cartao titulo="Lançamentos" preenchido={false}>
          <TabelaDados
            rotulo="Lançamentos do pedido"
            colunas={COLUNAS_LANCAMENTOS}
            linhas={pedido.lancamentos}
            chaveLinha={(l) => l.id}
          />
        </Cartao>
      </div>
      {podeEstornar && (
        <ModalEstorno
          pedido={pedido}
          aberto={estornando}
          aoFechar={() => {
            definirEstornando(false);
          }}
        />
      )}
    </>
  );
}
