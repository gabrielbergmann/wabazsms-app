import { Plus, Wallet } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useListarRecargas } from '@/compartilhado/api/gerado/hooks/recargas/recargas';
import type { Recarga } from '@/compartilhado/api/gerado/modelos';
import { STATUS_RECARGA, statusRecarga } from '@/compartilhado/dominio/status-recarga';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatusRecarga } from '@/compartilhado/ui/selo-status-recarga';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import {
  esquemaFiltrosRecargas,
  parametrosDasRecargas,
  TAMANHO_PAGINA_CARTEIRA,
} from '../esquemas/filtros-carteira';

const OPCOES_STATUS = STATUS_RECARGA.map((status) => ({
  valor: status,
  rotulo: statusRecarga[status].rotulo,
}));

const COLUNAS: ColunaTabela<Recarga>[] = [
  { id: 'criadoEm', titulo: 'Criada em', celula: (r) => formatarDataHora(r.criadoEm) },
  {
    id: 'valor',
    titulo: 'Valor',
    alinhamento: 'direita',
    celula: (r) => <span className="num">{formatarDinheiro(r.valorCentavos)}</span>,
  },
  { id: 'status', titulo: 'Status', celula: (r) => <SeloStatusRecarga status={r.status} /> },
  {
    id: 'confirmadaEm',
    titulo: 'Confirmada em',
    celula: (r) => (r.confirmadaEm === null ? '—' : formatarDataHora(r.confirmadaEm)),
  },
];

/** `/carteira/recargas` (RF20, RF21): histórico das recargas, com o status na URL. */
export function PaginaRecargas() {
  const navegar = useNavigate();
  const { podeNaApi } = usePermissao();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosRecargas);
  const recargas = useListarRecargas(parametrosDasRecargas(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });
  const podeRecarregar = podeNaApi('carteira:recarregar');
  const comFiltro = filtros.status !== '';

  const linkRecarga = (
    <Link to="/carteira/recarga" className={classesBotao({ variante: 'primario' })}>
      <Plus aria-hidden="true" size={15} />
      Adicionar saldo
    </Link>
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Recargas"
        descricao="Histórico das recargas por Pix."
        acoes={podeRecarregar ? linkRecarga : undefined}
      />
      <Cartao preenchido={false}>
        <BarraFiltros>
          <SeletorDropdown
            rotulo="Status"
            opcoes={OPCOES_STATUS}
            valor={filtros.status}
            aoMudar={(valor) => {
              definirFiltros({ status: esquemaFiltrosRecargas.shape.status.parse(valor) });
            }}
          />
        </BarraFiltros>
        {recargas.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={recargas.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Recargas da organização"
            colunas={COLUNAS}
            linhas={recargas.data?.itens}
            chaveLinha={(r) => r.id}
            carregando={recargas.isPending}
            aoClicarLinha={(r) => void navegar(`/carteira/recargas/${r.id}`)}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_CARTEIRA,
              total: recargas.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
            vazio={
              <EstadoVazio
                icone={<Wallet size={18} />}
                titulo={comFiltro ? 'Nenhuma recarga encontrada' : 'Nenhuma recarga ainda'}
                acao={
                  comFiltro ? (
                    <Botao
                      onClick={() => {
                        definirFiltros({ status: '' });
                      }}
                    >
                      Limpar filtros
                    </Botao>
                  ) : podeRecarregar ? (
                    linkRecarga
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
