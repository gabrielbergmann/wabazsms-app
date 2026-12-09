import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';

/** `LANDING_NAO_ENCONTRADA` (404) ou id que não é UUID (400). */
export function naoEncontrada(erro: unknown): boolean {
  return erro instanceof ErroApi && (erro.status === 404 || erro.status === 400);
}

/** RF34: estado vazio com o caminho de volta à lista. */
export function LandingNaoEncontrada({ titulo }: { titulo: string }) {
  return (
    <>
      <CabecalhoPagina titulo={titulo} />
      <Cartao>
        <EstadoVazio
          icone={<SearchX size={18} />}
          titulo="Landing page não encontrada"
          descricao="Ela não existe, foi excluída ou é de outra organização."
          acao={
            <Link to="/landings" className={classesBotao({ variante: 'primario' })}>
              Voltar para landing pages
            </Link>
          }
        />
      </Cartao>
    </>
  );
}
