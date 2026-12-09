import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { cabecalhoIdempotencia } from '@/compartilhado/api/cliente-http';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getListarPedidosPlataformaQueryKey,
  getObterPedidoPlataformaQueryKey,
  useEstornarPedidoPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { PedidoPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import { useChaveIdempotencia } from '@/compartilhado/hooks/use-chave-idempotencia';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EntradaDinheiro } from '@/compartilhado/ui/entrada-dinheiro';
import { Modal } from '@/compartilhado/ui/modal';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { erroDoMotivo, MOTIVO_MAXIMO } from '../esquemas/motivo';
import { criarEsquemaValorEstorno, erroDoValor } from '../esquemas/valores';
import { erroDoMotivoNaApi } from './modal-motivo';

/** Estorno acima do estornável: o `detail` traz o máximo e vai para o campo de valor (RF29). */
export const CODIGO_ESTORNO_INVALIDO = 'PLATAFORMA_ESTORNO_INVALIDO';

/** Quanto ainda dá para estornar: capturado menos o já estornado (RF28). */
export function estornavelCentavos(pedido: {
  valorCapturadoCentavos: number;
  estornadoCentavos: number;
}): number {
  return Math.max(0, pedido.valorCapturadoCentavos - pedido.estornadoCentavos);
}

function erroDoValorNaApi(erro: ErroApi | null): string | undefined {
  if (erro === null) return undefined;
  if (erro.codigo === CODIGO_ESTORNO_INVALIDO) return erro.detail;
  return erro.errosPorCampo.valorCentavos;
}

export interface PropsModalEstorno {
  pedido: PedidoPlataformaDetalhe;
  aberto: boolean;
  aoFechar: () => void;
}

/**
 * Estorno manual (fluxo 5, RF28, RF29, RNF04): valor (sugere o máximo estornável) e motivo →
 * `ConfirmacaoAcao` (nasce a `Idempotency-Key`) → `POST .../pedidos/{pedidoId}/estornos`.
 */
export function ModalEstorno({ pedido, aberto, aoFechar }: PropsModalEstorno) {
  const idFormulario = useId();
  const queryClient = useQueryClient();
  const maximo = estornavelCentavos(pedido);
  const esquemaValor = criarEsquemaValorEstorno(maximo);
  const { chave, nova, descartar } = useChaveIdempotencia();
  const estornar = useEstornarPedidoPlataforma({
    mutation: { meta: { erroTratadoNaTela: true } },
    ...(chave !== null && { request: cabecalhoIdempotencia(chave) }),
  });
  const [valor, definirValor] = useState<number | null>(maximo);
  const [motivo, definirMotivo] = useState('');
  const [validar, definirValidar] = useState(false);
  const [confirmando, definirConfirmando] = useState(false);
  const [recusa, definirRecusa] = useState<ErroApi | null>(null);

  const erroValor =
    (validar ? erroDoValor(esquemaValor, valor) : undefined) ?? erroDoValorNaApi(recusa);
  const erroMotivo = (validar ? erroDoMotivo(motivo) : undefined) ?? erroDoMotivoNaApi(recusa);

  function fechar() {
    definirValor(maximo);
    definirMotivo('');
    definirValidar(false);
    definirConfirmando(false);
    definirRecusa(null);
    estornar.reset();
    descartar();
    aoFechar();
  }

  function continuar() {
    definirValidar(true);
    if (erroDoValor(esquemaValor, valor) !== undefined || erroDoMotivo(motivo) !== undefined) {
      return;
    }
    definirRecusa(null);
    estornar.reset();
    nova();
    definirConfirmando(true);
  }

  function voltarAoFormulario() {
    definirConfirmando(false);
    estornar.reset();
    descartar();
  }

  function confirmar() {
    estornar.mutate(
      {
        organizacaoId: pedido.organizacao.id,
        pedidoId: pedido.id,
        data: { valorCentavos: valor ?? 0, motivo: motivo.trim() },
      },
      {
        onSuccess: (resultado) => {
          void queryClient.invalidateQueries({
            queryKey: getObterPedidoPlataformaQueryKey(pedido.id),
          });
          void queryClient.invalidateQueries({ queryKey: getListarPedidosPlataformaQueryKey() });
          exibirToast({
            tom: 'sucesso',
            titulo: 'Estorno realizado',
            descricao: `Total estornado no pedido: ${formatarDinheiro(resultado.valorEstornadoTotalCentavos)}.`,
          });
          fechar();
        },
        onError: (erro) => {
          if (erroDoValorNaApi(erro) !== undefined || erroDoMotivoNaApi(erro) !== undefined) {
            definirRecusa(erro);
            voltarAoFormulario();
          }
        },
      },
    );
  }

  const textoAcao = `Estornar ${formatarDinheiro(valor ?? 0)}`;

  return (
    <>
      <Modal
        aberto={aberto && !confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) fechar();
        }}
        titulo="Estornar pedido"
        descricao={`O valor volta ao saldo disponível de ${pedido.organizacao.nome}.`}
        rodape={
          <>
            <Botao onClick={fechar}>Cancelar</Botao>
            <Botao type="submit" form={idFormulario} variante="primario">
              Continuar
            </Botao>
          </>
        }
      >
        <form
          id={idFormulario}
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(evento) => {
            evento.preventDefault();
            continuar();
          }}
        >
          <CampoFormulario
            rotulo="Valor do estorno"
            dica={`Em reais. Máximo: ${formatarDinheiro(maximo)}.`}
            erro={erroValor}
            obrigatorio
          >
            <EntradaDinheiro
              valorCentavos={valor}
              aoMudar={(centavos) => {
                definirValor(centavos);
                definirRecusa(null);
              }}
            />
          </CampoFormulario>
          <CampoFormulario
            rotulo="Motivo"
            dica={`${motivo.trim().length} de ${MOTIVO_MAXIMO} caracteres (mínimo de 10).`}
            erro={erroMotivo}
            obrigatorio
          >
            <AreaTexto
              value={motivo}
              maxLength={MOTIVO_MAXIMO}
              onChange={(evento) => {
                definirMotivo(evento.target.value);
                definirRecusa(null);
              }}
            />
          </CampoFormulario>
          <ResumoValores
            linhas={[
              { rotulo: 'Capturado', valor: formatarDinheiro(pedido.valorCapturadoCentavos) },
              { rotulo: 'Já estornado', valor: formatarDinheiro(pedido.estornadoCentavos) },
            ]}
            total={{ rotulo: 'Estornável', valor: formatarDinheiro(maximo) }}
          />
        </form>
      </Modal>
      <ConfirmacaoAcao
        aberto={aberto && confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) voltarAoFormulario();
        }}
        titulo="Confirmar estorno"
        descricao={`${textoAcao} para ${pedido.organizacao.nome}?`}
        rotuloCancelar="Voltar"
        rotuloConfirmar={estornar.isError ? 'Tentar de novo' : textoAcao}
        variante="destaque"
        carregando={estornar.isPending}
        aoConfirmar={confirmar}
      >
        <div className="flex flex-col gap-3">
          <p className="text-[13.5px] break-words">
            <span className="text-texto-2">Motivo: </span>
            {motivo.trim()}
          </p>
          {estornar.isError && (
            <Aviso tom="erro" codigoRastreio={estornar.error.rastreio}>
              {estornar.error.detail}
            </Aviso>
          )}
        </div>
      </ConfirmacaoAcao>
    </>
  );
}
