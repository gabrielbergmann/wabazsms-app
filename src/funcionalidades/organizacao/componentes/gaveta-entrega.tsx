import { RotateCw } from 'lucide-react';
import {
  useObterEntregaWebhook,
  useReenviarEntregaWebhook,
} from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import type { EntregaWebhookDetalheHistoricoTentativasItem } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { BotaoCopiar } from '@/compartilhado/ui/botao-copiar';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { Gaveta } from '@/compartilhado/ui/gaveta';
import { LinhaDoTempo, type ItemLinhaDoTempo } from '@/compartilhado/ui/linha-do-tempo';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { eventoWebhook, formatarCorpoEntrega, statusEntrega } from '../dominio/integracoes';
import { useAtualizarIntegracoes } from '../hooks/use-atualizar-integracoes';

export const MENSAGEM_ENTREGA_REENVIADA = 'Entrega reenviada.';

/** Tentativa como etapa da linha do tempo: 2xx é sucesso; o resto (ou sem resposta) é falha. */
function itemTentativa(tentativa: EntregaWebhookDetalheHistoricoTentativasItem): ItemLinhaDoTempo {
  const http = tentativa.statusHttp;
  const sucesso = http !== null && http >= 200 && http < 300;
  return {
    id: String(tentativa.numero),
    titulo: `Tentativa ${String(tentativa.numero)} · ${http === null ? 'sem resposta' : `HTTP ${String(http)}`}`,
    descricao: [`${String(tentativa.duracaoMs)} ms`, tentativa.erro]
      .filter((parte) => parte !== null)
      .join(' · '),
    horario: formatarDataHora(tentativa.iniciadaEm),
    estado: sucesso ? 'concluida' : 'falha',
  };
}

export interface PropsGavetaEntrega {
  idWebhook: string;
  /** Entrega aberta; continua preenchida enquanto a gaveta fecha. */
  entregaId: string | null;
  aberto: boolean;
  aoFechar: () => void;
}

/**
 * Detalhe da entrega (RF37, RF38): tentativas e o corpo enviado como texto (ADR-007, RNF02).
 * A consulta só roda com a gaveta aberta.
 */
export function GavetaEntrega({ idWebhook, entregaId, aberto, aoFechar }: PropsGavetaEntrega) {
  const atualizar = useAtualizarIntegracoes();
  const consulta = useObterEntregaWebhook(idWebhook, entregaId ?? '', {
    query: { enabled: aberto && entregaId !== null, meta: { erroTratadoNaTela: true } },
  });
  const reenviar = useReenviarEntregaWebhook({ mutation: { meta: { erroTratadoNaTela: true } } });
  const entrega = consulta.data;

  function reenviarEntrega() {
    if (entregaId === null) return;
    reenviar.mutate(
      { id: idWebhook, entregaId },
      {
        onSuccess: () => {
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_ENTREGA_REENVIADA });
          void atualizar.entrega(idWebhook, entregaId);
          void atualizar.entregas(idWebhook);
        },
        onError: (erro) => {
          exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
        },
      },
    );
  }

  return (
    <Gaveta
      aberto={aberto}
      aoMudarAberto={(proximo) => {
        if (!proximo) aoFechar();
      }}
      titulo="Entrega do webhook"
      descricao={entrega === undefined ? undefined : eventoWebhook[entrega.tipoEvento]}
      rodape={
        entrega !== undefined && entrega.status !== 'PENDENTE' ? (
          <Botao
            icone={<RotateCw aria-hidden="true" size={15} />}
            carregando={reenviar.isPending}
            onClick={reenviarEntrega}
          >
            Reenviar
          </Botao>
        ) : undefined
      }
    >
      {consulta.isError ? (
        <AvisoErroApi erro={consulta.error} />
      ) : entrega === undefined ? (
        <Esqueleto linhas={6} rotulo="Carregando a entrega" />
      ) : (
        <div className="flex flex-col gap-5">
          <ListaChaveValor
            itens={[
              {
                chave: 'Status',
                valor: (
                  <SeloStatus
                    tom={statusEntrega[entrega.status].tom}
                    ponto
                    pulsar={entrega.status === 'PENDENTE'}
                  >
                    {statusEntrega[entrega.status].rotulo}
                  </SeloStatus>
                ),
              },
              { chave: 'Evento', valor: <span className="mono">{entrega.tipoEvento}</span> },
              { chave: 'Id do evento', valor: <span className="mono">{entrega.eventoId}</span> },
              { chave: 'Tentativas', valor: entrega.tentativas },
              { chave: 'Reenvios', valor: entrega.reenvios },
              { chave: 'Último status HTTP', valor: entrega.ultimoStatusHttp ?? '—' },
              { chave: 'Último erro', valor: entrega.ultimoErro ?? '—' },
              { chave: 'Criada em', valor: formatarDataHora(entrega.criadoEm) },
              {
                chave: 'Entregue em',
                valor: entrega.entregueEm === null ? '—' : formatarDataHora(entrega.entregueEm),
              },
            ]}
          />
          <section className="flex flex-col gap-2">
            <h3 className="text-[13.5px] font-semibold">Tentativas</h3>
            {entrega.historicoTentativas.length === 0 ? (
              <p className="text-texto-2">Nenhuma tentativa ainda.</p>
            ) : (
              <LinhaDoTempo
                rotulo="Tentativas da entrega"
                itens={entrega.historicoTentativas.map(itemTentativa)}
              />
            )}
          </section>
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold">Corpo enviado</h3>
              <BotaoCopiar texto={entrega.corpo} rotulo="Copiar corpo" variante="fantasma" />
            </div>
            <pre className="m-0 rounded-padrao border border-borda bg-superficie-2 p-3 font-mono text-[12.5px] leading-[1.6] break-all whitespace-pre-wrap">
              {formatarCorpoEntrega(entrega.corpo)}
            </pre>
          </section>
        </div>
      )}
    </Gaveta>
  );
}
