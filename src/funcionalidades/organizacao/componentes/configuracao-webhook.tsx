import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, Pencil, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  getObterWebhookQueryKey,
  useAtualizarWebhook,
  useRemoverWebhook,
  useRotacionarSegredoWebhook,
  useTestarWebhook,
} from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import type { Webhook } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Interruptor } from '@/compartilhado/ui/interruptor';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { eventoWebhook } from '../dominio/integracoes';
import { useAtualizarIntegracoes } from '../hooks/use-atualizar-integracoes';
import { DialogoSegredoUnico } from './dialogo-segredo-unico';
import { DialogoWebhook } from './dialogo-webhook';

export const AVISO_ROTACIONAR_SEGREDO =
  'O segredo atual deixa de valer: atualize o seu sistema com o novo.';
export const MENSAGEM_TESTE_ENVIADO = 'Evento de teste enviado. Veja o resultado nas entregas.';
export const MENSAGEM_WEBHOOK_REMOVIDO = 'Webhook removido.';
export const CAMINHO_LISTA_WEBHOOKS = '/organizacao/api?aba=webhooks';

type Confirmacao = 'rotacionar' | 'remover' | null;

export interface PropsConfiguracaoWebhook {
  webhook: Webhook;
  podeGerenciar: boolean;
}

/**
 * Dados e ações do webhook (RF31 a RF35): ativar e desativar na hora, editar, enviar teste,
 * rotacionar o segredo (mostrado uma vez, ADR-005) e remover.
 */
export function ConfiguracaoWebhook({ webhook, podeGerenciar }: PropsConfiguracaoWebhook) {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const atualizar = useAtualizarIntegracoes();
  const opcoes = { mutation: { meta: { erroTratadoNaTela: true } } };
  const alternar = useAtualizarWebhook(opcoes);
  const testar = useTestarWebhook(opcoes);
  const remover = useRemoverWebhook(opcoes);
  const rotacionar = useRotacionarSegredoWebhook({
    mutation: { gcTime: 0, meta: { erroTratadoNaTela: true } },
  });
  const [editando, definirEditando] = useState(false);
  const [confirmacao, definirConfirmacao] = useState<Confirmacao>(null);

  function alternarAtivo(ativo: boolean) {
    alternar.mutate(
      { id: webhook.id, data: { ativo } },
      {
        onSuccess: (salvo) => {
          queryClient.setQueryData(getObterWebhookQueryKey(webhook.id), salvo);
          exibirToast({
            tom: 'sucesso',
            titulo: ativo ? 'Webhook ativado.' : 'Webhook desativado.',
          });
          void atualizar.webhooks();
        },
        onError: (erro) => {
          exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
        },
      },
    );
  }

  function enviarTeste() {
    testar.mutate(
      { id: webhook.id },
      {
        onSuccess: () => {
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_TESTE_ENVIADO });
          void atualizar.entregas(webhook.id);
        },
        onError: (erro) => {
          exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
        },
      },
    );
  }

  function fecharConfirmacao() {
    remover.reset();
    if (rotacionar.data === undefined) rotacionar.reset();
    definirConfirmacao(null);
  }

  function confirmar() {
    if (confirmacao === 'rotacionar') {
      rotacionar.mutate(
        { id: webhook.id },
        {
          onSuccess: () => {
            definirConfirmacao(null);
          },
        },
      );
      return;
    }
    remover.mutate(
      { id: webhook.id },
      {
        onSuccess: () => {
          definirConfirmacao(null);
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_WEBHOOK_REMOVIDO });
          // Sem invalidar o detalhe: a consulta seria refeita e responderia 404.
          queryClient.removeQueries({ queryKey: getObterWebhookQueryKey(webhook.id) });
          void atualizar.webhooks();
          void navegar(CAMINHO_LISTA_WEBHOOKS);
        },
      },
    );
  }

  const mutacaoConfirmada = confirmacao === 'rotacionar' ? rotacionar : remover;

  return (
    <Cartao titulo="Configuração">
      <div className="flex flex-col gap-4">
        <Interruptor
          rotulo="Ativo"
          descricao={
            webhook.ativo
              ? 'Recebe os eventos assinados.'
              : 'Não recebe eventos enquanto estiver desligado.'
          }
          marcado={webhook.ativo}
          desabilitado={!podeGerenciar || alternar.isPending}
          aoMudar={alternarAtivo}
        />
        <ListaChaveValor
          itens={[
            { chave: 'URL', valor: <span className="mono break-all">{webhook.url}</span> },
            { chave: 'Descrição', valor: webhook.descricao ?? '—' },
            {
              chave: 'Eventos',
              valor: (
                <ul className="m-0 flex list-none flex-col p-0">
                  {webhook.eventos.map((evento) => (
                    <li key={evento}>{eventoWebhook[evento]}</li>
                  ))}
                </ul>
              ),
            },
            { chave: 'Cadastrado em', valor: formatarDataHora(webhook.criadoEm) },
            { chave: 'Atualizado em', valor: formatarDataHora(webhook.atualizadoEm) },
          ]}
        />
        {podeGerenciar && (
          <div className="flex flex-wrap gap-2">
            <Botao
              icone={<Pencil aria-hidden="true" size={15} />}
              onClick={() => {
                definirEditando(true);
              }}
            >
              Editar webhook
            </Botao>
            <Botao
              icone={<Send aria-hidden="true" size={15} />}
              carregando={testar.isPending}
              onClick={enviarTeste}
            >
              Enviar teste
            </Botao>
            <Botao
              icone={<KeyRound aria-hidden="true" size={15} />}
              onClick={() => {
                definirConfirmacao('rotacionar');
              }}
            >
              Rotacionar segredo
            </Botao>
            <Botao
              variante="perigo"
              icone={<Trash2 aria-hidden="true" size={15} />}
              onClick={() => {
                definirConfirmacao('remover');
              }}
            >
              Remover webhook
            </Botao>
          </div>
        )}
      </div>
      {podeGerenciar && (
        <>
          <DialogoWebhook
            aberto={editando}
            webhook={webhook}
            aoFechar={() => {
              definirEditando(false);
            }}
          />
          <ConfirmacaoAcao
            aberto={confirmacao !== null}
            aoMudarAberto={(aberto) => {
              if (!aberto) fecharConfirmacao();
            }}
            titulo={confirmacao === 'remover' ? 'Remover webhook?' : 'Rotacionar segredo?'}
            descricao={
              confirmacao === 'remover' ? (
                <>
                  <span className="mono break-all">{webhook.url}</span> deixa de receber eventos e o
                  histórico de entregas é apagado.
                </>
              ) : (
                AVISO_ROTACIONAR_SEGREDO
              )
            }
            rotuloConfirmar={confirmacao === 'remover' ? 'Remover webhook' : 'Rotacionar segredo'}
            rotuloCancelar="Voltar"
            variante={confirmacao === 'remover' ? 'perigo' : 'primario'}
            carregando={mutacaoConfirmada.isPending}
            aoConfirmar={confirmar}
          >
            {mutacaoConfirmada.isError ? (
              <AvisoErroApi erro={mutacaoConfirmada.error} focar />
            ) : undefined}
          </ConfirmacaoAcao>
          <DialogoSegredoUnico
            segredo={rotacionar.data?.segredo}
            titulo="Novo segredo do webhook"
            descricao={<span className="mono break-all">{webhook.url}</span>}
            rotulo="Segredo de assinatura"
            rotuloCopiar="Copiar segredo"
            aviso={AVISO_ROTACIONAR_SEGREDO}
            aoFechar={() => {
              rotacionar.reset();
            }}
          />
        </>
      )}
    </Cartao>
  );
}
