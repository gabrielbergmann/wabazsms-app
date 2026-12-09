import {
  useListarAtivacoesWaba,
  useListarWabasMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { LinhaDoTempo } from '@/compartilhado/ui/linha-do-tempo';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarTelefone } from '@/compartilhado/utilitarios/telefone';
import { DialogoPin } from './dialogo-pin';
import { etapaAtivacao, etapasDaAtivacao, statusAtivacao } from './rotulos-ativacao';

export const TEXTO_FALHA_ATIVACAO =
  'O número comprado continua seu; o pedido segue as regras de venda concluída.';

export interface PropsCartaoAcompanhamentoAtivacao {
  idPedido: string;
  /** `pedido.ativacaoWaba.nomeExibicao`, mostrado enquanto a ativação carrega. */
  nomeExibicao: string;
}

const opcoes = { query: { meta: { erroTratadoNaTela: true } } };

/**
 * Cartão "Ativação na WABA" do detalhe do pedido (RF20 a RF23): lê a ativação pelo id do
 * pedido (o pedido não traz o id da ativação) e se atualiza pelo SSE `pedido.atualizado`, que
 * invalida `/v1/meta/ativacoes` (RF21). Só existe para quem tem `meta:ler` (ADR-006).
 */
export function CartaoAcompanhamentoAtivacao({
  idPedido,
  nomeExibicao,
}: PropsCartaoAcompanhamentoAtivacao) {
  const { podeNaApi } = usePermissao();
  const consulta = useListarAtivacoesWaba({ pedidoId: idPedido }, opcoes);
  const wabas = useListarWabasMeta(undefined, opcoes);
  const ativacao = consulta.data?.itens[0];

  if (consulta.isPending) {
    return (
      <Cartao titulo="Ativação na WABA">
        <Esqueleto linhas={4} rotulo="Carregando a ativação" />
      </Cartao>
    );
  }
  if (consulta.isError) {
    return (
      <Cartao titulo="Ativação na WABA">
        <AvisoErroApi erro={consulta.error} />
      </Cartao>
    );
  }
  if (ativacao === undefined) {
    return (
      <Cartao titulo="Ativação na WABA">
        <ListaChaveValor itens={[{ chave: 'Nome de exibição', valor: nomeExibicao }]} />
      </Cartao>
    );
  }

  const status = statusAtivacao[ativacao.status];
  const waba = wabas.data?.itens.find((item) => item.id === ativacao.wabaId);
  const podeVerPin =
    ativacao.status === 'CONCLUIDA' && ativacao.temPin && podeNaApi('meta:gerenciar');

  return (
    <Cartao
      titulo="Ativação na WABA"
      acoes={
        <SeloStatus tom={status.tom} pulsar={'pulsar' in status} ponto>
          {status.rotulo}
        </SeloStatus>
      }
    >
      <div className="flex flex-col gap-4">
        <ListaChaveValor
          itens={[
            {
              chave: 'WABA',
              valor:
                ativacao.wabaId === null
                  ? 'Não está mais conectada'
                  : (waba?.nome ?? waba?.metaWabaId ?? '—'),
            },
            { chave: 'Nome de exibição', valor: ativacao.nomeExibicao },
            {
              chave: 'Número',
              valor:
                ativacao.numeroTelefone === null ? (
                  'Aguardando o número'
                ) : (
                  <span className="mono">{formatarTelefone(ativacao.numeroTelefone)}</span>
                ),
            },
            { chave: 'Etapa', valor: etapaAtivacao[ativacao.etapa] },
          ]}
        />
        {ativacao.status === 'FALHOU' && (
          <Aviso tom="erro" titulo="A ativação falhou">
            {ativacao.erro !== null && <span className="block">{ativacao.erro.mensagem}</span>}
            <span className="mt-1 block">{TEXTO_FALHA_ATIVACAO}</span>
          </Aviso>
        )}
        <LinhaDoTempo
          rotulo="Etapas da ativação na WABA"
          itens={etapasDaAtivacao(ativacao).map((etapa) => ({
            id: etapa.etapa,
            titulo: etapa.rotulo,
            estado: etapa.estado,
            ...(etapa.ocorridaEm !== null && { horario: formatarDataHora(etapa.ocorridaEm) }),
          }))}
        />
        {podeVerPin && (
          <div>
            <DialogoPin idAtivacao={ativacao.id} />
          </div>
        )}
      </div>
    </Cartao>
  );
}
