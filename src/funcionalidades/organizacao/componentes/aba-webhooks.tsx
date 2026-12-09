import { Webhook as IconeWebhook } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useListarWebhooks } from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import type { Webhook } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { configSituacaoWebhook, eventoWebhook } from '../dominio/integracoes';

export function caminhoWebhook(id: string): string {
  return `/organizacao/api/webhooks/${id}`;
}

export interface PropsAbaWebhooks {
  podeGerenciar: boolean;
  /** Abre "Novo webhook" a partir do estado vazio. */
  aoCriar: () => void;
}

/** Aba "Webhooks" de `/organizacao/api` (RF27): cada linha leva ao detalhe. */
export function AbaWebhooks({ podeGerenciar, aoCriar }: PropsAbaWebhooks) {
  const navegar = useNavigate();
  const webhooks = useListarWebhooks({ query: { meta: { erroTratadoNaTela: true } } });

  const colunas: ColunaTabela<Webhook>[] = [
    {
      id: 'url',
      titulo: 'URL',
      celula: (webhook) => (
        <div className="flex max-w-[420px] flex-col">
          <span className="mono truncate">{webhook.url}</span>
          {webhook.descricao !== null && (
            <span className="truncate text-[12.5px] text-texto-2">{webhook.descricao}</span>
          )}
        </div>
      ),
    },
    {
      id: 'eventos',
      titulo: 'Eventos',
      ocultarNoCelular: true,
      celula: (webhook) => (
        <ul className="m-0 flex list-none flex-col p-0 text-[13px]">
          {webhook.eventos.map((evento) => (
            <li key={evento}>{eventoWebhook[evento]}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'situacao',
      titulo: 'Situação',
      celula: (webhook) => {
        const situacao = configSituacaoWebhook(webhook.ativo);
        return (
          <SeloStatus tom={situacao.tom} ponto>
            {situacao.rotulo}
          </SeloStatus>
        );
      },
    },
    {
      id: 'falhasSeguidas',
      titulo: 'Falhas seguidas',
      alinhamento: 'direita',
      celula: (webhook) => (
        <span className={webhook.falhasSeguidas > 0 ? 'text-perigo-texto' : undefined}>
          {webhook.falhasSeguidas}
        </span>
      ),
    },
  ];

  if (webhooks.isError) {
    return (
      <div className="p-[18px]">
        <AvisoErroApi erro={webhooks.error} />
      </div>
    );
  }
  return (
    <TabelaDados
      rotulo="Webhooks"
      colunas={colunas}
      linhas={webhooks.data?.itens}
      chaveLinha={(webhook) => webhook.id}
      carregando={webhooks.isPending}
      aoClicarLinha={(webhook) => {
        void navegar(caminhoWebhook(webhook.id));
      }}
      vazio={
        <EstadoVazio
          icone={<IconeWebhook size={18} />}
          titulo="Nenhum webhook cadastrado"
          descricao="Cadastre uma URL para receber os eventos de pedido e de carteira no seu sistema."
          acao={
            podeGerenciar ? (
              <Botao variante="primario" onClick={aoCriar}>
                Novo webhook
              </Botao>
            ) : undefined
          }
        />
      }
    />
  );
}
