import { ArrowLeft, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useObterPedido } from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import { nivel } from '@/compartilhado/dominio/nivel';
import { useDefinirTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatusPedido } from '@/compartilhado/ui/selo-status-pedido';
import { AcoesPedido } from '../componentes/acoes-pedido';
import { CartaoAcompanhamentoAtivacao } from '../componentes/ativacao-waba/cartao-acompanhamento-ativacao';
import { CartaoAcompanhamento } from '../componentes/cartao-acompanhamento';
import { DadosPedido } from '../componentes/dados-pedido';
import { LinhaDoTempoPedido } from '../componentes/linha-do-tempo-pedido';

/** 404 do pedido, ou id que nem é UUID (a API responde 400 na validação do caminho). */
function naoEncontrado(erro: unknown): boolean {
  return erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
}

const linkVoltar = (
  <Link to="/pedidos" className={classesBotao({ variante: 'secundario' })}>
    <ArrowLeft aria-hidden="true" size={15} />
    Voltar
  </Link>
);

/**
 * `/pedidos/:idPedido` (RF12 a RF23). Os dados chegam pelo hook gerado; o SSE da casca
 * invalida `/v1/pedidos` e a tela se atualiza sozinha (RF15). O título usa só o nível, nunca o
 * número (RNF04).
 */
export function PaginaDetalhePedido() {
  const { idPedido = '' } = useParams();
  const { podeNaApi } = usePermissao();
  const consulta = useObterPedido(idPedido, {
    query: { meta: { erroTratadoNaTela: true } },
  });
  const pedido = consulta.data;
  // Trilha "Pedido {Nível}", sem o número (RNF04).
  useDefinirTituloRota(pedido === undefined ? undefined : `Pedido ${nivel[pedido.nivel].rotulo}`);

  if (consulta.isPending) {
    return (
      <>
        <CabecalhoPagina titulo="Detalhe do pedido" acoes={linkVoltar} />
        <Cartao>
          <Esqueleto linhas={6} rotulo="Carregando o pedido" />
        </Cartao>
      </>
    );
  }

  if (pedido === undefined) {
    return (
      <>
        <CabecalhoPagina titulo="Detalhe do pedido" acoes={linkVoltar} />
        <Cartao>
          {naoEncontrado(consulta.error) ? (
            <EstadoVazio
              icone={<SearchX size={18} />}
              titulo="Pedido não encontrado"
              descricao="Ele não existe ou é de outra organização."
              acao={
                <Link to="/pedidos" className={classesBotao({ variante: 'primario' })}>
                  Voltar para pedidos
                </Link>
              }
            />
          ) : (
            <AvisoErroApi erro={consulta.error} />
          )}
        </Cartao>
      </>
    );
  }

  return (
    <>
      <CabecalhoPagina
        titulo={`Pedido ${nivel[pedido.nivel].rotulo}`}
        descricao={<SeloStatusPedido status={pedido.status} />}
        acoes={linkVoltar}
      />
      <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-4 max-[1101px]:grid-cols-1">
        <div className="flex flex-col gap-4">
          <CartaoAcompanhamento
            pedido={pedido}
            {...(podeNaApi('pedidos:criar') && { acoes: <AcoesPedido pedido={pedido} /> })}
          />
          {/* Ativação na WABA (spec 006, RF20 e ADR-006): só com `meta:ler`. */}
          {pedido.ativacaoWaba !== null && podeNaApi('meta:ler') && (
            <CartaoAcompanhamentoAtivacao
              idPedido={pedido.id}
              nomeExibicao={pedido.ativacaoWaba.nomeExibicao}
            />
          )}
        </div>
        <div className="flex flex-col gap-4">
          <DadosPedido pedido={pedido} />
          <LinhaDoTempoPedido pedido={pedido} />
        </div>
      </div>
    </>
  );
}
