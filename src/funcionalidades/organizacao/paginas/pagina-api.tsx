import { BookOpen, Plus } from 'lucide-react';
import { useState } from 'react';
import { configuracao } from '@/compartilhado/configuracao';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Abas } from '@/compartilhado/ui/abas';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { AbaChavesApi } from '../componentes/aba-chaves-api';
import { AbaWebhooks } from '../componentes/aba-webhooks';
import { DialogoNovaChave } from '../componentes/dialogo-nova-chave';
import { DialogoWebhook } from '../componentes/dialogo-webhook';
import { esquemaFiltrosApi } from '../esquemas/filtros-integracoes';

/** Documentação pública da API (RF26): `VITE_API_URL` + `/v1/docs`. */
export function urlDocumentacaoApi(urlApi: string = configuracao.urlApi): string {
  return `${urlApi.replace(/\/+$/, '')}/v1/docs`;
}

/** `/organizacao/api`: chaves de API e webhooks de saída (RF21 a RF29), aba na URL. */
export function PaginaApi() {
  const { podeNaApi } = usePermissao();
  const podeGerenciar = podeNaApi('integracoes:gerenciar');
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosApi);
  const [criando, definirCriando] = useState<'chave' | 'webhook' | null>(null);

  function fechar() {
    definirCriando(null);
  }

  return (
    <>
      <CabecalhoPagina
        titulo="API e webhooks"
        descricao="Integre o WabazSMS ao seu sistema com chaves de API e receba eventos por webhook."
        acoes={
          <>
            <a
              href={urlDocumentacaoApi()}
              target="_blank"
              rel="noopener noreferrer"
              className={classesBotao({ variante: 'secundario' })}
            >
              <BookOpen aria-hidden="true" size={15} />
              Documentação da API
            </a>
            {podeGerenciar && (
              <Botao
                variante="primario"
                icone={<Plus aria-hidden="true" size={15} />}
                onClick={() => {
                  definirCriando(filtros.aba === 'chaves' ? 'chave' : 'webhook');
                }}
              >
                {filtros.aba === 'chaves' ? 'Nova chave de API' : 'Novo webhook'}
              </Botao>
            )}
          </>
        }
      />
      <Abas
        rotulo="API e webhooks"
        valor={filtros.aba}
        aoMudar={(aba) => {
          definirFiltros({ aba });
        }}
        abas={[
          {
            valor: 'chaves',
            rotulo: 'Chaves de API',
            conteudo: (
              <Cartao preenchido={false}>
                <AbaChavesApi
                  podeGerenciar={podeGerenciar}
                  aoCriar={() => {
                    definirCriando('chave');
                  }}
                />
              </Cartao>
            ),
          },
          {
            valor: 'webhooks',
            rotulo: 'Webhooks',
            conteudo: (
              <Cartao preenchido={false}>
                <AbaWebhooks
                  podeGerenciar={podeGerenciar}
                  aoCriar={() => {
                    definirCriando('webhook');
                  }}
                />
              </Cartao>
            ),
          },
        ]}
      />
      {podeGerenciar && (
        <>
          <DialogoNovaChave aberto={criando === 'chave'} aoFechar={fechar} />
          <DialogoWebhook aberto={criando === 'webhook'} aoFechar={fechar} />
        </>
      )}
    </>
  );
}
