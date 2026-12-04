import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { classesBotao } from '@/compartilhado/ui/botao';

/** ErrorBoundary da raiz: mensagem amigável e código de rastreio, nunca a pilha. */
export function PaginaErro() {
  const erro = useRouteError();
  const mensagem =
    erro instanceof ErroApi
      ? erro.detail
      : isRouteErrorResponse(erro) && erro.status === 404
        ? 'Página não encontrada.'
        : MENSAGEM_ERRO_INESPERADO;
  const rastreio = erro instanceof ErroApi ? erro.rastreio : undefined;

  return (
    <main
      id="conteudo"
      className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-4 px-4 py-12"
    >
      <title>Algo deu errado · WabazSMS</title>
      <h1 className="text-[22px] font-[650] tracking-[-0.02em]">Algo deu errado</h1>
      <Aviso tom="erro" codigoRastreio={rastreio}>
        {mensagem}
      </Aviso>
      <div className="flex gap-2">
        <button
          type="button"
          className={classesBotao({ variante: 'primario' })}
          onClick={() => {
            window.location.reload();
          }}
        >
          Tentar de novo
        </button>
        <Link to="/" className={classesBotao()}>
          Ir para o início
        </Link>
      </div>
    </main>
  );
}
