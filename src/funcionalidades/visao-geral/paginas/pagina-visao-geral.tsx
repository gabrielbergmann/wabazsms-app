import { CheckCircle2, Clock, PlusCircle, Plus, Smartphone, Wallet } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useObterCarteira } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import { useListarPedidos } from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import type { PedidoResumo } from '@/compartilhado/api/gerado/modelos';
import { nivel as configNivel } from '@/compartilhado/dominio/nivel';
import { juntarStatus, STATUS_EM_ANDAMENTO } from '@/compartilhado/dominio/status-pedido';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatusPedido } from '@/compartilhado/ui/selo-status-pedido';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarTempoRelativo } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { formatarTelefone } from '@/compartilhado/utilitarios/telefone';
import { useTaxaSucesso } from '../hooks/use-taxa-sucesso';

/** Linhas das duas tabelas da visão geral (RF03). */
export const TAMANHO_TABELAS_VISAO_GERAL = 5;
export const DICA_SEM_FINALIZADOS = 'Sem pedidos finalizados nos últimos 30 dias';

const PARAMETROS_EM_ANDAMENTO = {
  status: juntarStatus(STATUS_EM_ANDAMENTO),
  tamanho: TAMANHO_TABELAS_VISAO_GERAL,
};
const PARAMETROS_ULTIMOS = { tamanho: TAMANHO_TABELAS_VISAO_GERAL };
const META_TELA = { meta: { erroTratadoNaTela: true } };

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

const colunaNumero: ColunaTabela<PedidoResumo> = {
  id: 'numero',
  titulo: 'Número',
  celula: (p) =>
    p.numeroTelefone === null ? (
      '—'
    ) : (
      <span className="font-mono">{formatarTelefone(p.numeroTelefone)}</span>
    ),
};
const colunaNivel: ColunaTabela<PedidoResumo> = {
  id: 'nivel',
  titulo: 'Nível',
  celula: (p) => configNivel[p.nivel].rotulo,
};
const colunaStatus: ColunaTabela<PedidoResumo> = {
  id: 'status',
  titulo: 'Status',
  celula: (p) => <SeloStatusPedido status={p.status} />,
};
const colunaCriadoEm: ColunaTabela<PedidoResumo> = {
  id: 'criadoEm',
  titulo: 'Criado em',
  celula: (p) => formatarTempoRelativo(p.criadoEm),
};

/** A lista não traz `janelaExpiraEm`: "Em andamento" mostra há quanto tempo o pedido existe. */
const COLUNAS_EM_ANDAMENTO = [colunaNumero, colunaNivel, colunaStatus, colunaCriadoEm];
const COLUNAS_ULTIMOS: ColunaTabela<PedidoResumo>[] = [
  colunaNumero,
  colunaNivel,
  colunaStatus,
  {
    id: 'valor',
    titulo: 'Valor',
    alinhamento: 'direita',
    celula: (p) => formatarDinheiro(p.precoCentavos),
  },
  { ...colunaCriadoEm, ocultarNoCelular: true },
];

/**
 * `/` (RF01 a RF04): saldo, pedidos em andamento, taxa de sucesso de 30 dias, as duas tabelas
 * e o atalho de compra. No máximo 5 consultas: carteira, em andamento, duas de taxa e últimos
 * (RNF03).
 */
export function PaginaVisaoGeral() {
  const navegar = useNavigate();
  const sessao = useSessao();
  const { podeNaApi } = usePermissao();
  const podeComprar = podeNaApi('pedidos:criar');
  const podeLerPedidos = podeNaApi('pedidos:ler');
  const carteira = useObterCarteira({
    query: { enabled: podeNaApi('carteira:ler-saldo'), ...META_TELA },
  });
  const emAndamento = useListarPedidos(PARAMETROS_EM_ANDAMENTO, {
    query: { enabled: podeLerPedidos, ...META_TELA },
  });
  const ultimos = useListarPedidos(PARAMETROS_ULTIMOS, {
    query: { enabled: podeLerPedidos, ...META_TELA },
  });
  const taxa = useTaxaSucesso(podeLerPedidos);

  const abrirPedido = (pedido: PedidoResumo) => void navegar(`/pedidos/${pedido.id}`);
  const linkComprar = (
    <Link to="/pedidos/novo" className={classesBotao({ variante: 'primario' })}>
      <PlusCircle aria-hidden="true" size={15} />
      Comprar número
    </Link>
  );
  const semPedidos = ultimos.data?.total === 0;

  return (
    <>
      <CabecalhoPagina
        titulo={sessao === undefined ? 'Visão geral' : `Olá, ${primeiroNome(sessao.usuario.nome)}`}
        descricao="Resumo da operação da sua organização."
        acoes={
          podeNaApi('carteira:recarregar') || podeComprar ? (
            <>
              {podeNaApi('carteira:recarregar') && (
                <Link to="/carteira/recarga" className={classesBotao()}>
                  <Plus aria-hidden="true" size={15} />
                  Adicionar saldo
                </Link>
              )}
              {podeComprar && linkComprar}
            </>
          ) : undefined
        }
      />
      <div className="mb-4 grid grid-cols-3 gap-4 max-[1101px]:grid-cols-2 max-[601px]:grid-cols-1">
        <CartaoMetrica
          rotulo="Saldo disponível"
          icone={<Wallet aria-hidden="true" />}
          valor={
            carteira.data === undefined
              ? '—'
              : formatarDinheiro(carteira.data.saldoDisponivelCentavos)
          }
          {...(carteira.data !== undefined && {
            detalhe: `Reservado: ${formatarDinheiro(carteira.data.saldoReservadoCentavos)}`,
          })}
        />
        <CartaoMetrica
          rotulo="Pedidos em andamento"
          icone={<Clock aria-hidden="true" />}
          valor={emAndamento.data === undefined ? '—' : emAndamento.data.total}
        />
        <CartaoMetrica
          rotulo="Taxa de sucesso (30 dias)"
          icone={<CheckCircle2 aria-hidden="true" />}
          valor={taxa.taxa === undefined || taxa.taxa === null ? '—' : `${taxa.taxa}%`}
          {...(taxa.taxa === null && { detalhe: DICA_SEM_FINALIZADOS })}
        />
      </div>
      {carteira.isError && (
        <div className="mb-4">
          <AvisoErroApi erro={carteira.error} />
        </div>
      )}
      <div className="grid grid-cols-[minmax(0,1fr)_340px] items-start gap-4 max-[1101px]:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-4">
          {semPedidos ? (
            <Cartao>
              <EstadoVazio
                icone={<Smartphone size={18} />}
                titulo="Nenhum pedido ainda"
                descricao={
                  podeComprar
                    ? 'Compre um número e receba o código de verificação na tela.'
                    : 'Os pedidos da organização aparecem aqui.'
                }
                {...(podeComprar && { acao: linkComprar })}
              />
            </Cartao>
          ) : (
            <>
              <Cartao
                titulo="Em andamento"
                preenchido={false}
                acoes={
                  <Link
                    to={`/pedidos?status=${PARAMETROS_EM_ANDAMENTO.status}`}
                    className="text-[13px] font-medium text-destaque"
                  >
                    Ver todos
                  </Link>
                }
              >
                {emAndamento.isError ? (
                  <div className="p-[18px]">
                    <AvisoErroApi erro={emAndamento.error} />
                  </div>
                ) : (
                  <TabelaDados
                    rotulo="Pedidos em andamento"
                    compacta
                    colunas={COLUNAS_EM_ANDAMENTO}
                    linhas={emAndamento.data?.itens}
                    chaveLinha={(p) => p.id}
                    carregando={emAndamento.isPending}
                    aoClicarLinha={abrirPedido}
                    vazio={<EstadoVazio titulo="Nenhum pedido em andamento" />}
                  />
                )}
              </Cartao>
              <Cartao
                titulo="Últimos pedidos"
                preenchido={false}
                acoes={
                  <Link to="/pedidos" className="text-[13px] font-medium text-destaque">
                    Ver todos
                  </Link>
                }
              >
                {ultimos.isError ? (
                  <div className="p-[18px]">
                    <AvisoErroApi erro={ultimos.error} />
                  </div>
                ) : (
                  <TabelaDados
                    rotulo="Últimos pedidos"
                    compacta
                    colunas={COLUNAS_ULTIMOS}
                    linhas={ultimos.data?.itens}
                    chaveLinha={(p) => p.id}
                    carregando={ultimos.isPending}
                    aoClicarLinha={abrirPedido}
                  />
                )}
              </Cartao>
            </>
          )}
        </div>
        {podeComprar && (
          <Cartao titulo="Comprar um número">
            <div className="flex flex-col items-start gap-3">
              <p className="text-texto-2">
                Compre um número e receba o código de verificação na tela.
              </p>
              {linkComprar}
            </div>
          </Cartao>
        )}
      </div>
    </>
  );
}
