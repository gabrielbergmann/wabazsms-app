import { Construction } from 'lucide-react';
import { useTituloRota } from '@/compartilhado/hooks/use-titulo-rota';
import { CabecalhoPagina } from './cabecalho-pagina';
import { Cartao } from './cartao';
import { EstadoVazio } from './estado-vazio';

/** Página provisória das rotas cujas telas chegam nas próximas specs. */
export function PaginaEmConstrucao() {
  const titulo = useTituloRota() ?? 'Em construção';
  return (
    <>
      <CabecalhoPagina titulo={titulo} />
      <Cartao preenchido={false}>
        <EstadoVazio
          icone={<Construction size={18} />}
          titulo="Em construção"
          descricao="Esta tela chega numa próxima entrega."
        />
      </Cartao>
    </>
  );
}
