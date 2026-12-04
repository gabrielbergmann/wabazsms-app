import { SearchX } from 'lucide-react';
import { Link } from 'react-router';
import { classesBotao } from '@/compartilhado/ui/botao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';

/** Caminho inexistente (RF23). */
export function PaginaNaoEncontrada() {
  return (
    <main id="conteudo" className="mx-auto flex min-h-full max-w-lg flex-col justify-center px-4">
      <title>Página não encontrada · WabazSMS</title>
      <h1 className="sr-only">Página não encontrada</h1>
      <EstadoVazio
        icone={<SearchX size={18} />}
        titulo="Página não encontrada"
        descricao="O endereço não existe ou mudou de lugar."
        acao={
          <Link to="/" className={classesBotao({ variante: 'primario' })}>
            Voltar ao início
          </Link>
        }
      />
    </main>
  );
}
