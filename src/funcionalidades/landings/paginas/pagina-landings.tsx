import { Eye, Globe, MoreHorizontal, Pencil, PlusCircle, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useListarLandings } from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { Landing } from '@/compartilhado/api/gerado/modelos';
import { STATUS_LANDING, statusLanding } from '@/compartilhado/dominio/status-landing';
import { useCopiar } from '@/compartilhado/hooks/use-copiar';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { MenuAcoes, type ItemMenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeloStatusLanding } from '@/compartilhado/ui/selo-status-landing';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { AvisoSemGarantia } from '../componentes/aviso-sem-garantia';
import { ConfirmacaoExcluirLanding } from '../componentes/confirmacao-excluir-landing';
import { podeEditar, podeExcluir } from '../dominio/regras-landing';
import {
  esquemaFiltrosLandings,
  parametrosDaLista,
  TAMANHO_PAGINA_LANDINGS,
} from '../esquemas/filtros-landings';

const OPCOES_STATUS = STATUS_LANDING.map((status) => ({
  valor: status,
  rotulo: statusLanding[status].rotulo,
}));

function linkCriar() {
  return (
    <Link to="/landings/nova" className={classesBotao({ variante: 'primario' })}>
      <PlusCircle aria-hidden="true" size={15} />
      Criar nova landing page
    </Link>
  );
}

/**
 * `/landings` (RF01 a RF05): landings da organização ativa, paginadas no servidor, com filtro
 * de status na URL e as ações de cada linha.
 */
export function PaginaLandings() {
  const navegar = useNavigate();
  const { copiar } = useCopiar();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosLandings);
  const [aExcluir, definirAExcluir] = useState<Landing | null>(null);
  const landings = useListarLandings(parametrosDaLista(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });

  async function copiarEndereco(url: string) {
    const copiou = await copiar(url);
    exibirToast(
      copiou
        ? { tom: 'sucesso', titulo: 'Endereço copiado' }
        : { tom: 'erro', titulo: 'Não foi possível copiar. Selecione e copie à mão.' },
    );
  }

  function itensDoMenu(landing: Landing): ItemMenuAcoes[] {
    const itens: ItemMenuAcoes[] = [
      {
        rotulo: 'Abrir',
        icone: <Eye aria-hidden="true" size={15} />,
        aoSelecionar: () => void navegar(`/landings/${landing.id}`),
      },
    ];
    if (podeEditar(landing.status)) {
      itens.push({
        rotulo: 'Editar',
        icone: <Pencil aria-hidden="true" size={15} />,
        aoSelecionar: () => void navegar(`/landings/${landing.id}/editar`),
      });
    }
    const { url } = landing;
    if (url !== null) {
      itens.push({
        rotulo: 'Copiar endereço',
        icone: <Globe aria-hidden="true" size={15} />,
        aoSelecionar: () => void copiarEndereco(url),
      });
    }
    if (podeExcluir(landing.status)) {
      itens.push({
        rotulo: 'Excluir',
        icone: <Trash2 aria-hidden="true" size={15} />,
        perigo: true,
        aoSelecionar: () => {
          definirAExcluir(landing);
        },
      });
    }
    return itens;
  }

  const colunas: ColunaTabela<Landing>[] = [
    { id: 'nome', titulo: 'Página', celula: (l) => <span className="font-medium">{l.nome}</span> },
    {
      id: 'endereco',
      titulo: 'Endereço',
      ocultarNoCelular: true,
      celula: (l) =>
        l.url === null ? (
          <span className="text-texto-3">—</span>
        ) : (
          <span className="font-mono text-[12.5px] break-all">{l.url}</span>
        ),
    },
    { id: 'status', titulo: 'Status', celula: (l) => <SeloStatusLanding status={l.status} /> },
    {
      id: 'venceEm',
      titulo: 'Vence em',
      celula: (l) => (l.venceEm === null ? '—' : formatarDataHora(l.venceEm)),
    },
    {
      id: 'criadoEm',
      titulo: 'Criada em',
      ocultarNoCelular: true,
      celula: (l) => formatarDataHora(l.criadoEm),
    },
    {
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (l) => (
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
            itens={itensDoMenu(l)}
            gatilho={
              <Botao variante="fantasma" tamanho="icone" aria-label={`Ações da landing ${l.nome}`}>
                <MoreHorizontal aria-hidden="true" size={16} />
              </Botao>
            }
          />
        </span>
      ),
    },
  ];

  const comFiltro = filtros.status !== '';

  return (
    <>
      <CabecalhoPagina
        titulo="Landing pages"
        descricao="Páginas institucionais para apresentar sua empresa com consistência."
        acoes={linkCriar()}
      />
      <AvisoSemGarantia className="mb-4" />
      <Cartao preenchido={false}>
        <BarraFiltros>
          <Selecao
            aria-label="Status"
            tamanho="sm"
            textoVazio="Todos os status"
            opcoes={OPCOES_STATUS}
            value={filtros.status}
            onChange={(evento) => {
              definirFiltros({
                status: esquemaFiltrosLandings.shape.status.parse(evento.target.value),
                pagina: 1,
              });
            }}
          />
        </BarraFiltros>
        {landings.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={landings.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Landing pages da organização"
            colunas={colunas}
            linhas={landings.data?.itens}
            chaveLinha={(l) => l.id}
            carregando={landings.isPending}
            aoClicarLinha={(l) => void navegar(`/landings/${l.id}`)}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_LANDINGS,
              total: landings.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
            vazio={
              comFiltro ? (
                <EstadoVazio
                  titulo="Nenhuma landing page encontrada"
                  acao={
                    <Botao
                      onClick={() => {
                        definirFiltros({ status: '', pagina: 1 });
                      }}
                    >
                      Limpar filtros
                    </Botao>
                  }
                />
              ) : (
                <EstadoVazio
                  icone={<Globe size={18} />}
                  titulo="Nenhuma landing page criada"
                  descricao="Monte uma página institucional da empresa em poucas etapas."
                  acao={linkCriar()}
                />
              )
            }
          />
        )}
      </Cartao>
      <ConfirmacaoExcluirLanding
        landing={aExcluir}
        aoFechar={() => {
          definirAExcluir(null);
        }}
      />
    </>
  );
}
