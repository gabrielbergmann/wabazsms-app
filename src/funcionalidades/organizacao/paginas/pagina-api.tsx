import { BookOpen, KeyRound } from 'lucide-react';
import { configuracao } from '@/compartilhado/configuracao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { classesBotao } from '@/compartilhado/ui/botao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';

export const TITULO_API_EM_BREVE = 'Chaves de API e webhooks em breve';

/** Documentação pública da API (RF26): `VITE_API_URL` + `/v1/docs`. */
export function urlDocumentacaoApi(urlApi: string = configuracao.urlApi): string {
  return `${urlApi.replace(/\/+$/, '')}/v1/docs`;
}

/**
 * `/organizacao/api` em estado "em breve" (ADR-034 do `prd.md`).
 *
 * Chaves de API e webhooks (RF21 a RF25, RF27 a RF39) dependem da spec 009 da API, que
 * ainda não existe: não há rota no `openapi.json` nem hook gerado. Quando ela chegar, esta
 * página dá lugar às abas "Chaves de API" e "Webhooks" e entra a rota
 * `/organizacao/api/webhooks/:id`. Só o link da documentação (RF26) já vale.
 */
export function PaginaApi() {
  return (
    <>
      <CabecalhoPagina
        titulo="API e webhooks"
        descricao="Integre o WabazSMS ao seu sistema com chaves de API e receba eventos por webhook."
        acoes={
          <a
            href={urlDocumentacaoApi()}
            target="_blank"
            rel="noopener noreferrer"
            className={classesBotao({ variante: 'secundario' })}
          >
            <BookOpen aria-hidden="true" size={15} />
            Documentação da API
          </a>
        }
      />
      <Cartao className="max-w-[720px]">
        <EstadoVazio
          icone={<KeyRound size={18} />}
          titulo={TITULO_API_EM_BREVE}
          descricao="Estamos terminando a criação de chaves de API e o cadastro de webhooks. Enquanto isso, a documentação já mostra como a integração vai funcionar."
        />
      </Cartao>
    </>
  );
}
