import { ArrowLeft, SearchX } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { useObterWebhook } from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { CAMINHO_LISTA_WEBHOOKS, ConfiguracaoWebhook } from '../componentes/configuracao-webhook';
import { EntregasWebhook } from '../componentes/entregas-webhook';
import { InstrucaoAssinatura } from '../componentes/instrucao-assinatura';
import {
  configSituacaoWebhook,
  textoFalhasSeguidas,
  webhookNaoEncontrado,
} from '../dominio/integracoes';

const linkVoltar = (
  <Link to={CAMINHO_LISTA_WEBHOOKS} className={classesBotao({ variante: 'secundario' })}>
    <ArrowLeft aria-hidden="true" size={15} />
    Voltar
  </Link>
);

/**
 * `/organizacao/api/webhooks/:idWebhook` (RF30 a RF39): dados, ações, entregas e a instrução
 * de verificação da assinatura.
 */
export function PaginaWebhook() {
  const { idWebhook = '' } = useParams();
  const { podeNaApi } = usePermissao();
  const consulta = useObterWebhook(idWebhook, { query: { meta: { erroTratadoNaTela: true } } });
  const webhook = consulta.data;

  if (consulta.isPending) {
    return (
      <>
        <CabecalhoPagina titulo="Webhook" acoes={linkVoltar} />
        <Cartao>
          <Esqueleto linhas={6} rotulo="Carregando o webhook" />
        </Cartao>
      </>
    );
  }

  if (webhook === undefined) {
    return (
      <>
        <CabecalhoPagina titulo="Webhook" acoes={linkVoltar} />
        <Cartao>
          {webhookNaoEncontrado(consulta.error) ? (
            <EstadoVazio
              icone={<SearchX size={18} />}
              titulo="Webhook não encontrado"
              descricao="Ele foi removido ou é de outra organização."
              acao={
                <Link
                  to={CAMINHO_LISTA_WEBHOOKS}
                  className={classesBotao({ variante: 'primario' })}
                >
                  Voltar para webhooks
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

  const situacao = configSituacaoWebhook(webhook.ativo);
  return (
    <>
      <CabecalhoPagina
        titulo="Webhook"
        descricao={
          <span className="flex flex-wrap items-center gap-2">
            <span className="mono break-all">{webhook.url}</span>
            <SeloStatus tom={situacao.tom} ponto>
              {situacao.rotulo}
            </SeloStatus>
          </span>
        }
        acoes={linkVoltar}
      />
      {(webhook.desativadoMotivo !== null && !webhook.ativo) || webhook.falhasSeguidas > 0 ? (
        <div className="mb-4 flex flex-col gap-2">
          {!webhook.ativo && webhook.desativadoMotivo !== null && (
            <Aviso tom="alerta" titulo="Webhook desativado">
              {webhook.desativadoMotivo}
              {webhook.desativadoEm !== null && ` (em ${formatarDataHora(webhook.desativadoEm)})`}
            </Aviso>
          )}
          {webhook.falhasSeguidas > 0 && (
            <Aviso tom="alerta">{textoFalhasSeguidas(webhook.falhasSeguidas)}</Aviso>
          )}
        </div>
      ) : null}
      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-4 max-[1101px]:grid-cols-1">
        <EntregasWebhook idWebhook={webhook.id} />
        <div className="flex flex-col gap-4">
          <ConfiguracaoWebhook
            webhook={webhook}
            podeGerenciar={podeNaApi('integracoes:gerenciar')}
          />
          <InstrucaoAssinatura />
        </div>
      </div>
    </>
  );
}
