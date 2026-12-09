import { useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import {
  getListarNotificacoesQueryKey,
  useListarNotificacoes,
  useMarcarNotificacaoLida,
  useMarcarTodasNotificacoesLidas,
} from '@/compartilhado/api/gerado/hooks/notificacoes/notificacoes';
import type { Notificacao } from '@/compartilhado/api/gerado/modelos';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Segmentado } from '@/compartilhado/ui/segmentado';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { caminhoInterno } from '@/compartilhado/utilitarios/caminho-seguro';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import {
  esquemaFiltrosNotificacoes,
  parametrosNotificacoes,
  TAMANHO_PAGINA_NOTIFICACOES,
} from '../esquemas/filtros-notificacoes';

type Modo = 'todas' | 'naoLidas';

const COLUNAS: ColunaTabela<Notificacao>[] = [
  {
    id: 'lida',
    titulo: <span className="sr-only">Situação</span>,
    celula: (item) =>
      item.lida ? (
        <span className="sr-only">Lida</span>
      ) : (
        <>
          <span aria-hidden="true" className="block size-[7px] rounded-full bg-destaque" />
          <span className="sr-only">Não lida</span>
        </>
      ),
  },
  {
    id: 'notificacao',
    titulo: <span className="sr-only">Notificação</span>,
    celula: (item) => (
      <span className="block min-w-0 whitespace-normal">
        <span className={item.lida ? 'block' : 'block font-semibold'}>{item.titulo}</span>
        <span className="block text-[13px] text-texto-2">{item.mensagem}</span>
      </span>
    ),
  },
  {
    id: 'criadoEm',
    titulo: <span className="sr-only">Data</span>,
    alinhamento: 'direita',
    celula: (item) => (
      <time dateTime={item.criadoEm} className="text-[12.5px] text-texto-3">
        {formatarDataHora(item.criadoEm)}
      </time>
    ),
  },
];

/**
 * `/notificacoes` (RF29, RF30): todas as notificações, da mais nova para a mais antiga, com o
 * filtro "Só não lidas" na URL. Clicar marca como lida e segue o link só se for interno.
 */
export function PaginaNotificacoes() {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosNotificacoes);
  const consulta = useListarNotificacoes(parametrosNotificacoes(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });
  // Sem parâmetros, a chave gerada é o prefixo do sino e de todas as páginas.
  const atualizar = () =>
    queryClient.invalidateQueries({ queryKey: getListarNotificacoesQueryKey() });
  const marcarUma = useMarcarNotificacaoLida({ mutation: { onSuccess: atualizar } });
  const marcarTodas = useMarcarTodasNotificacoesLidas({ mutation: { onSuccess: atualizar } });
  const naoLidas = consulta.data?.totalNaoLidas ?? 0;
  const soNaoLidas = filtros.apenasNaoLidas === 'true';

  function abrir(item: Notificacao) {
    if (!item.lida) marcarUma.mutate({ id: item.id });
    const destino = caminhoInterno(item.link);
    if (destino !== null) void navegar(destino);
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Notificações"
        descricao="Avisos de pedidos, da carteira e da organização."
        acoes={
          <Botao
            icone={<CheckCheck aria-hidden="true" size={15} />}
            disabled={naoLidas === 0}
            carregando={marcarTodas.isPending}
            onClick={() => {
              marcarTodas.mutate();
            }}
          >
            Marcar todas como lidas
          </Botao>
        }
      />
      <Cartao
        preenchido={false}
        titulo={
          <Segmentado<Modo>
            rotulo="Mostrar"
            opcoes={[
              { valor: 'todas', rotulo: 'Todas' },
              { valor: 'naoLidas', rotulo: 'Só não lidas', contagem: naoLidas },
            ]}
            valor={soNaoLidas ? 'naoLidas' : 'todas'}
            aoMudar={(modo) => {
              definirFiltros({ apenasNaoLidas: modo === 'naoLidas' ? 'true' : '' });
            }}
          />
        }
      >
        {consulta.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={consulta.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Notificações"
            colunas={COLUNAS}
            linhas={consulta.data?.itens}
            chaveLinha={(item) => item.id}
            carregando={consulta.isPending}
            aoClicarLinha={abrir}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_NOTIFICACOES,
              total: consulta.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
            vazio={
              <EstadoVazio
                icone={<Bell size={18} />}
                titulo={soNaoLidas ? 'Nenhuma notificação não lida' : 'Nenhuma notificação'}
                descricao="Avisos de pedidos e da carteira aparecem aqui."
              />
            }
          />
        )}
      </Cartao>
    </>
  );
}
