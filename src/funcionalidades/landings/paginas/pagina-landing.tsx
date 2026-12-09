import { Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  useListarPublicacoesLanding,
  useObterLanding,
} from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { PublicacaoLanding } from '@/compartilhado/api/gerado/modelos';
import { useContagemRegressiva } from '@/compartilhado/hooks/use-contagem-regressiva';
import { useDefinirTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { BotaoCopiar } from '@/compartilhado/ui/botao-copiar';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { ListaChaveValor, type ItemChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatusLanding } from '@/compartilhado/ui/selo-status-landing';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { AvisoSemGarantia } from '../componentes/aviso-sem-garantia';
import { ConfirmacaoExcluirLanding } from '../componentes/confirmacao-excluir-landing';
import { LandingNaoEncontrada, naoEncontrada } from '../componentes/landing-nao-encontrada';
import { LinkEndereco } from '../componentes/link-endereco';
import { ModalPrazoLanding } from '../componentes/modal-prazo-landing';
import {
  formatarPrazo,
  formatarTempoRestante,
  podeEditar,
  podeExcluir,
  podeRenovar,
  TEXTO_RETIRADA,
} from '../dominio/regras-landing';

const TIPOS_PUBLICACAO: Record<PublicacaoLanding['tipo'], string> = {
  PUBLICACAO: 'Publicação',
  RENOVACAO: 'Renovação',
};

function dataOuTraco(data: string | null): string {
  return data === null ? '—' : formatarDataHora(data);
}

const COLUNAS_PUBLICACOES: ColunaTabela<PublicacaoLanding>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (p) => formatarDataHora(p.criadoEm) },
  { id: 'tipo', titulo: 'Tipo', celula: (p) => TIPOS_PUBLICACAO[p.tipo] },
  { id: 'prazo', titulo: 'Prazo', celula: (p) => formatarPrazo(p.prazoHoras) },
  {
    id: 'valor',
    titulo: 'Valor',
    alinhamento: 'direita',
    celula: (p) => <span className="num">{formatarDinheiro(p.precoCentavos)}</span>,
  },
  {
    id: 'venceAntes',
    titulo: 'Vencia em',
    ocultarNoCelular: true,
    celula: (p) => dataOuTraco(p.venceEmAntes),
  },
  {
    id: 'venceDepois',
    titulo: 'Passou a vencer em',
    celula: (p) => formatarDataHora(p.venceEmDepois),
  },
];

/**
 * `/landings/:idLanding` (RF29 a RF34): status, endereço, vencimento com contagem regressiva,
 * janela de renovação, histórico de publicações pagas, renovação e exclusão.
 */
export function PaginaLanding() {
  const { idLanding = '' } = useParams();
  const navegar = useNavigate();
  const consulta = useObterLanding(idLanding, { query: { meta: { erroTratadoNaTela: true } } });
  const landing = consulta.data;
  const publicacoes = useListarPublicacoesLanding(idLanding, {
    query: { enabled: landing !== undefined, meta: { erroTratadoNaTela: true } },
  });
  const [renovando, definirRenovando] = useState(false);
  const [excluindo, definirExcluindo] = useState(false);
  const publicada = landing?.status === 'PUBLICADA';
  const contagem = useContagemRegressiva(publicada ? landing.venceEm : null);
  useDefinirTituloRota(landing?.nome);

  // Uma releitura quando o relógio chega ao vencimento com a landing publicada.
  const venceuPeloRelogio = publicada && landing.venceEm !== null && contagem.terminou;
  const { refetch } = consulta;
  const releuAoVencer = useRef(false);
  useEffect(() => {
    if (!venceuPeloRelogio || releuAoVencer.current) return;
    releuAoVencer.current = true;
    void refetch();
  }, [venceuPeloRelogio, refetch]);

  if (consulta.isPending) {
    return (
      <>
        <CabecalhoPagina titulo="Landing page" />
        <Cartao>
          <Esqueleto linhas={6} rotulo="Carregando a landing page" />
        </Cartao>
      </>
    );
  }

  if (landing === undefined) {
    if (naoEncontrada(consulta.error)) return <LandingNaoEncontrada titulo="Landing page" />;
    return (
      <>
        <CabecalhoPagina titulo="Landing page" />
        <AvisoErroApi erro={consulta.error} />
      </>
    );
  }

  const itens: ItemChaveValor[] = [
    { chave: 'Status', valor: <SeloStatusLanding status={landing.status} /> },
    {
      chave: 'Endereço',
      valor:
        landing.url === null ? (
          <span className="text-texto-3">
            {landing.slug === null ? 'Definido na publicação' : `${landing.slug} (após publicar)`}
          </span>
        ) : (
          <span className="flex flex-wrap items-center gap-2">
            <LinkEndereco url={landing.url} />
            <BotaoCopiar texto={landing.url} rotulo="Copiar endereço" tamanho="sm" />
          </span>
        ),
    },
  ];
  if (publicada && landing.venceEm !== null) {
    itens.push({
      chave: 'Vence em',
      valor: (
        <span>
          {formatarDataHora(landing.venceEm)}{' '}
          <span className="text-texto-3">
            (faltam <span className="num">{formatarTempoRestante(contagem.segundosRestantes)}</span>
            )
          </span>
        </span>
      ),
    });
  }
  if (landing.status === 'VENCIDA') {
    itens.push(
      { chave: 'Venceu em', valor: dataOuTraco(landing.vencidaEm) },
      { chave: 'Pode renovar até', valor: dataOuTraco(landing.renovavelAte) },
    );
  }
  itens.push(
    { chave: 'Primeira publicação', valor: dataOuTraco(landing.publicadaPrimeiraVezEm) },
    { chave: 'Criada em', valor: formatarDataHora(landing.criadoEm) },
  );

  return (
    <>
      <CabecalhoPagina
        titulo={landing.nome}
        acoes={
          <>
            {podeExcluir(landing.status) && (
              <Botao
                variante="perigo"
                onClick={() => {
                  definirExcluindo(true);
                }}
              >
                <Trash2 aria-hidden="true" size={15} />
                Excluir
              </Botao>
            )}
            {podeEditar(landing.status) && (
              <Link to={`/landings/${landing.id}/editar`} className={classesBotao()}>
                <Pencil aria-hidden="true" size={15} />
                Editar
              </Link>
            )}
            {podeRenovar(landing) && (
              <Botao
                variante="destaque"
                onClick={() => {
                  definirRenovando(true);
                }}
              >
                <RefreshCw aria-hidden="true" size={15} />
                Renovar
              </Botao>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        {landing.status === 'RETIRADA' && <Aviso tom="erro">{TEXTO_RETIRADA}</Aviso>}
        <AvisoSemGarantia />
        <Cartao titulo="Resumo">
          <ListaChaveValor itens={itens} />
        </Cartao>
        <Cartao titulo="Publicações pagas" preenchido={false}>
          {publicacoes.isError ? (
            <div className="p-[18px]">
              <AvisoErroApi erro={publicacoes.error} />
            </div>
          ) : (
            <TabelaDados
              rotulo="Publicações pagas da landing"
              colunas={COLUNAS_PUBLICACOES}
              linhas={publicacoes.data?.itens}
              chaveLinha={(p) => p.id}
              carregando={publicacoes.isPending}
              vazio={
                <EstadoVazio
                  titulo="Nenhuma publicação ainda"
                  descricao="A publicação e as renovações aparecem aqui, com o valor pago."
                />
              }
            />
          )}
        </Cartao>
      </div>
      <ModalPrazoLanding
        idLanding={landing.id}
        modo="renovar"
        aberto={renovando}
        aoFechar={() => {
          definirRenovando(false);
        }}
      />
      <ConfirmacaoExcluirLanding
        landing={excluindo ? landing : null}
        aoFechar={() => {
          definirExcluindo(false);
        }}
        aoExcluir={() => {
          void navegar('/landings');
        }}
      />
    </>
  );
}
