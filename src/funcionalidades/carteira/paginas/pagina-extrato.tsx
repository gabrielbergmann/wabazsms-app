import { Download, ReceiptText } from 'lucide-react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useListarLancamentos } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import type { Lancamento } from '@/compartilhado/api/gerado/modelos';
import {
  juntarTipos,
  separarTipos,
  TIPOS_LANCAMENTO,
  tipoLancamento,
} from '@/compartilhado/dominio/tipo-lancamento';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Entrada } from '@/compartilhado/ui/entrada';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro, formatarDinheiroComSinal } from '@/compartilhado/utilitarios/dinheiro';
import { DescricaoLancamento } from '../componentes/descricao-lancamento';
import {
  esquemaFiltrosExtrato,
  FILTROS_EXTRATO_VAZIOS,
  parametrosDoCsv,
  parametrosDoExtrato,
  TAMANHO_PAGINA_CARTEIRA,
  temFiltroExtrato,
} from '../esquemas/filtros-carteira';
import {
  CODIGO_EXPORTACAO_GRANDE_DEMAIS,
  DICA_EXPORTACAO_GRANDE_DEMAIS,
  useExportarExtrato,
} from '../hooks/use-exportar-extrato';

const OPCOES_TIPO = TIPOS_LANCAMENTO.map((tipo) => ({
  valor: tipo,
  rotulo: tipoLancamento[tipo].rotulo,
}));

const COLUNAS: ColunaTabela<Lancamento>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (l) => formatarDataHora(l.criadoEm) },
  { id: 'descricao', titulo: 'Descrição', celula: (l) => <DescricaoLancamento lancamento={l} /> },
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
    id: 'reservado',
    titulo: 'Reservado',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (l) =>
      l.efeitoReservadoCentavos === 0 ? (
        '—'
      ) : (
        <span className="num whitespace-nowrap">
          {formatarDinheiroComSinal(l.efeitoReservadoCentavos)}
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

/** Erro da exportação (RF26): `detail` da API e, no extrato grande demais, a dica do período. */
function AvisoErroExportacao({ erro }: { erro: unknown }) {
  if (erro instanceof ErroApi && erro.codigo === CODIGO_EXPORTACAO_GRANDE_DEMAIS) {
    return (
      <Aviso tom="erro" codigoRastreio={erro.rastreio}>
        {erro.detail}
        <span className="mt-1 block font-medium">{DICA_EXPORTACAO_GRANDE_DEMAIS}</span>
      </Aviso>
    );
  }
  return <AvisoErroApi erro={erro} />;
}

/**
 * `/carteira/extrato` (RF22 a RF27): lançamentos do mais novo para o mais antigo, com tipo e
 * período na URL; período inválido mostra o erro no campo e não chama a API. O CSV usa os
 * mesmos filtros (RF25).
 */
export function PaginaExtrato() {
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosExtrato);
  const erroPeriodo = erroDoPeriodo(filtros.de, filtros.ate);
  const lancamentos = useListarLancamentos(parametrosDoExtrato(filtros), {
    query: { enabled: erroPeriodo === undefined, meta: { erroTratadoNaTela: true } },
  });
  const exportacao = useExportarExtrato();
  const comFiltro = temFiltroExtrato(filtros);

  return (
    <>
      <CabecalhoPagina
        titulo="Extrato"
        descricao="Todas as movimentações da carteira."
        acoes={
          <Botao
            icone={<Download aria-hidden="true" size={15} />}
            disabled={exportacao.exportando || erroPeriodo !== undefined}
            onClick={() => {
              exportacao.exportar(parametrosDoCsv(filtros));
            }}
          >
            {exportacao.exportando ? 'Gerando…' : 'Exportar CSV'}
          </Botao>
        }
      />
      {exportacao.erro !== null && (
        <div className="mb-4">
          <AvisoErroExportacao erro={exportacao.erro} />
        </div>
      )}
      <Cartao preenchido={false}>
        <BarraFiltros>
          <SeletorDropdown
            multiplo
            rotulo="Tipo"
            opcoes={OPCOES_TIPO}
            valor={separarTipos(filtros.tipo)}
            aoMudar={(valores) => {
              definirFiltros({ tipo: juntarTipos(valores) });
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
        </BarraFiltros>
        {erroPeriodo !== undefined ? (
          <EstadoVazio
            titulo="Período inválido"
            descricao="Corrija as datas do filtro para ver as movimentações."
          />
        ) : lancamentos.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={lancamentos.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Movimentações da carteira"
            colunas={COLUNAS}
            linhas={lancamentos.data?.itens}
            chaveLinha={(l) => l.id}
            carregando={lancamentos.isPending}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_CARTEIRA,
              total: lancamentos.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
            vazio={
              <EstadoVazio
                icone={<ReceiptText size={18} />}
                titulo={
                  comFiltro ? 'Nenhuma movimentação encontrada' : 'Nenhuma movimentação ainda'
                }
                acao={
                  comFiltro ? (
                    <Botao
                      onClick={() => {
                        definirFiltros(FILTROS_EXTRATO_VAZIOS);
                      }}
                    >
                      Limpar filtros
                    </Botao>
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
