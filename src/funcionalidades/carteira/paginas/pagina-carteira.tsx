import { Lock, Plus, ReceiptText, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  useListarLancamentos,
  useObterCarteira,
} from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import { useListarRecargas } from '@/compartilhado/api/gerado/hooks/recargas/recargas';
import type { Lancamento, Recarga } from '@/compartilhado/api/gerado/modelos';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatusRecarga } from '@/compartilhado/ui/selo-status-recarga';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro, formatarDinheiroComSinal } from '@/compartilhado/utilitarios/dinheiro';
import { DescricaoLancamento } from '../componentes/descricao-lancamento';
import { TEXTO_SALDO_SEM_DEVOLUCAO } from '../componentes/passo-termos';
import { TAMANHO_RECENTES } from '../esquemas/filtros-carteira';

export const TEXTO_ACEITE_PENDENTE = 'Aceite os Termos de Uso para fazer a primeira recarga.';

const PARAMETROS_RECENTES = { pagina: 1, tamanho: TAMANHO_RECENTES } as const;
const OPCOES_CONSULTA = { meta: { erroTratadoNaTela: true } } as const;

const COLUNAS_LANCAMENTOS: ColunaTabela<Lancamento>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (l) => formatarDataHora(l.criadoEm) },
  { id: 'descricao', titulo: 'Descrição', celula: (l) => <DescricaoLancamento lancamento={l} /> },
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

/** Pix ainda pagável: pendente e com o prazo no futuro (RF02). */
function pixEmAberto(recarga: Recarga, agora: number): boolean {
  return (
    recarga.status === 'PENDENTE' &&
    recarga.expiraEm !== null &&
    Date.parse(recarga.expiraEm) > agora
  );
}

/** Movimentações e recargas recentes (RF02), só para quem lê o extrato. */
function Recentes() {
  const [agora] = useState(() => Date.now());
  const lancamentos = useListarLancamentos(PARAMETROS_RECENTES, { query: OPCOES_CONSULTA });
  const recargas = useListarRecargas(PARAMETROS_RECENTES, { query: OPCOES_CONSULTA });

  const colunasRecargas: ColunaTabela<Recarga>[] = [
    { id: 'criadoEm', titulo: 'Criada em', celula: (r) => formatarDataHora(r.criadoEm) },
    {
      id: 'valor',
      titulo: 'Valor',
      alinhamento: 'direita',
      celula: (r) => <span className="num">{formatarDinheiro(r.valorCentavos)}</span>,
    },
    { id: 'status', titulo: 'Status', celula: (r) => <SeloStatusRecarga status={r.status} /> },
    {
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (r) =>
        pixEmAberto(r, agora) ? (
          <Link
            to={`/carteira/recargas/${r.id}`}
            className={classesBotao({ tamanho: 'sm' })}
            aria-label={`Continuar pagamento da recarga de ${formatarDinheiro(r.valorCentavos)}`}
          >
            Continuar pagamento
          </Link>
        ) : null,
    },
  ];

  return (
    <div className="grid grid-cols-2 items-start gap-4 max-[1101px]:grid-cols-1">
      <Cartao
        titulo="Movimentações recentes"
        preenchido={false}
        acoes={
          <Link
            to="/carteira/extrato"
            className={classesBotao({ tamanho: 'sm', variante: 'fantasma' })}
          >
            Ver extrato completo
          </Link>
        }
      >
        {lancamentos.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={lancamentos.error} />
          </div>
        ) : (
          <TabelaDados
            compacta
            rotulo="Movimentações recentes"
            colunas={COLUNAS_LANCAMENTOS}
            linhas={lancamentos.data?.itens}
            chaveLinha={(l) => l.id}
            carregando={lancamentos.isPending}
            vazio={
              <EstadoVazio icone={<ReceiptText size={18} />} titulo="Nenhuma movimentação ainda" />
            }
          />
        )}
      </Cartao>
      <Cartao
        titulo="Recargas recentes"
        preenchido={false}
        acoes={
          <Link
            to="/carteira/recargas"
            className={classesBotao({ tamanho: 'sm', variante: 'fantasma' })}
          >
            Ver todas as recargas
          </Link>
        }
      >
        {recargas.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={recargas.error} />
          </div>
        ) : (
          <TabelaDados
            compacta
            rotulo="Recargas recentes"
            colunas={colunasRecargas}
            linhas={recargas.data?.itens}
            chaveLinha={(r) => r.id}
            carregando={recargas.isPending}
            vazio={<EstadoVazio icone={<Wallet size={18} />} titulo="Nenhuma recarga ainda" />}
          />
        )}
      </Cartao>
    </div>
  );
}

/**
 * `/carteira` (RF01 a RF03): saldos, situação dos Termos e as últimas movimentações e
 * recargas. No máximo 3 consultas: carteira, lançamentos e recargas com `tamanho=5` (RNF03).
 */
export function PaginaCarteira() {
  const { podeNaApi } = usePermissao();
  const carteira = useObterCarteira({ query: OPCOES_CONSULTA });
  const podeRecarregar = podeNaApi('carteira:recarregar');
  const podeLerExtrato = podeNaApi('carteira:ler-extrato');

  const acoes = (
    <>
      {podeRecarregar && (
        <Link to="/carteira/recarga" className={classesBotao({ variante: 'primario' })}>
          <Plus aria-hidden="true" size={15} />
          Adicionar saldo
        </Link>
      )}
      {podeLerExtrato && (
        <Link to="/carteira/extrato" className={classesBotao({ variante: 'secundario' })}>
          <ReceiptText aria-hidden="true" size={15} />
          Ver extrato
        </Link>
      )}
    </>
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Carteira"
        descricao="Saldo pré-pago usado nas compras de números e landings."
        acoes={acoes}
      />
      <div className="flex flex-col gap-4">
        {carteira.isPending ? (
          <Cartao>
            <Esqueleto linhas={3} rotulo="Carregando o saldo" />
          </Cartao>
        ) : carteira.data === undefined ? (
          <AvisoErroApi erro={carteira.error} />
        ) : (
          <>
            {podeRecarregar && !carteira.data.termos.aceitos && (
              <Aviso
                tom="info"
                acao={
                  <Link to="/carteira/recarga" className={classesBotao({ tamanho: 'sm' })}>
                    Ler e aceitar os Termos
                  </Link>
                }
              >
                {TEXTO_ACEITE_PENDENTE}
              </Aviso>
            )}
            <div className="grid grid-cols-2 gap-4 max-[700px]:grid-cols-1">
              <CartaoMetrica
                rotulo="Saldo disponível"
                icone={<Wallet aria-hidden="true" />}
                valor={formatarDinheiro(carteira.data.saldoDisponivelCentavos)}
              />
              <CartaoMetrica
                rotulo="Saldo reservado"
                icone={<Lock aria-hidden="true" />}
                valor={formatarDinheiro(carteira.data.saldoReservadoCentavos)}
                detalhe="Valor separado para pedidos em andamento"
              />
            </div>
            <p className="text-[13px] text-texto-2">{TEXTO_SALDO_SEM_DEVOLUCAO}</p>
          </>
        )}
        {podeLerExtrato && <Recentes />}
      </div>
    </>
  );
}
