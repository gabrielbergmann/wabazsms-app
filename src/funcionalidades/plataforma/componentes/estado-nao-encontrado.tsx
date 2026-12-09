import { ArrowLeft, SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { AvisoErroPlataforma } from './aviso-erro-plataforma';

/** 404 do recurso (`PLATAFORMA_*_NAO_ENCONTRADO`) ou id inválido no caminho (400). */
export function ehNaoEncontrado(erro: unknown): boolean {
  return erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
}

export interface PropsDetalheIndisponivel {
  titulo: string;
  /** Lista para onde o "Voltar" leva (RF34). */
  voltarPara: string;
  rotuloVoltar: string;
  carregando: boolean;
  erro: unknown;
}

/** Link "Voltar" do cabeçalho dos detalhes da plataforma. */
export function LinkVoltar({ para }: { para: string }) {
  return (
    <Link to={para} className={classesBotao({ variante: 'secundario' })}>
      <ArrowLeft aria-hidden="true" size={15} />
      Voltar
    </Link>
  );
}

/**
 * Detalhe ainda sem dados: esqueleto carregando, "Não encontrado" com o caminho de volta
 * (RF34) ou o aviso de erro (RF03).
 */
export function DetalheIndisponivel({
  titulo,
  voltarPara,
  rotuloVoltar,
  carregando,
  erro,
}: PropsDetalheIndisponivel) {
  return (
    <>
      <CabecalhoPagina titulo={titulo} acoes={<LinkVoltar para={voltarPara} />} />
      <Cartao>
        {carregando ? (
          <Esqueleto linhas={6} rotulo="Carregando…" />
        ) : ehNaoEncontrado(erro) ? (
          <EstadoVazio
            icone={<SearchX size={18} />}
            titulo="Não encontrado"
            descricao="O registro não existe ou foi removido."
            acao={
              <Link to={voltarPara} className={classesBotao({ variante: 'primario' })}>
                {rotuloVoltar}
              </Link>
            }
          />
        ) : (
          <AvisoErroPlataforma erro={erro} />
        )}
      </Cartao>
    </>
  );
}
