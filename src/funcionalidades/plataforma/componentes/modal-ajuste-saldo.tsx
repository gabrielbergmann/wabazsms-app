import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { cabecalhoIdempotencia } from '@/compartilhado/api/cliente-http';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getListarLancamentosOrganizacaoPlataformaQueryKey,
  getObterOrganizacaoPlataformaQueryKey,
  useAjustarSaldoOrganizacaoPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { OrganizacaoPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import { useChaveIdempotencia } from '@/compartilhado/hooks/use-chave-idempotencia';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EntradaDinheiro } from '@/compartilhado/ui/entrada-dinheiro';
import { Modal } from '@/compartilhado/ui/modal';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { Segmentado } from '@/compartilhado/ui/segmentado';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDinheiro, formatarDinheiroComSinal } from '@/compartilhado/utilitarios/dinheiro';
import { erroDoMotivo, MOTIVO_MAXIMO } from '../esquemas/motivo';
import { erroDoValor, esquemaValorAjuste } from '../esquemas/valores';
import { erroDoMotivoNaApi } from './modal-motivo';

type Direcao = 'credito' | 'debito';

/** Recusas que voltam ao formulário com o `detail`, com o modal aberto (RF22). */
export const CODIGOS_RECUSA_AJUSTE: readonly string[] = [
  'PLATAFORMA_AJUSTE_ACIMA_DO_LIMITE',
  'CARTEIRA_SALDO_INSUFICIENTE',
  'PLATAFORMA_MOTIVO_OBRIGATORIO',
];

function ehRecusaDoFormulario(erro: ErroApi): boolean {
  return (
    CODIGOS_RECUSA_AJUSTE.includes(erro.codigo) ||
    erro.errosPorCampo.valorCentavos !== undefined ||
    erro.errosPorCampo.motivo !== undefined
  );
}

export interface PropsModalAjusteSaldo {
  organizacao: OrganizacaoPlataformaDetalhe;
  aberto: boolean;
  aoFechar: () => void;
}

/**
 * Ajuste de saldo (fluxo 4, RF21, RF22, RNF04): Crédito ou Débito, valor, motivo e o saldo
 * após → `ConfirmacaoAcao` (nasce a `Idempotency-Key`) → `POST .../carteira/ajustes` com o
 * valor com sinal. Falha sem resposta de negócio fica na confirmação, para tentar de novo com
 * a mesma chave.
 */
export function ModalAjusteSaldo({ organizacao, aberto, aoFechar }: PropsModalAjusteSaldo) {
  const idFormulario = useId();
  const queryClient = useQueryClient();
  const { chave, nova, descartar } = useChaveIdempotencia();
  const ajustar = useAjustarSaldoOrganizacaoPlataforma({
    mutation: { meta: { erroTratadoNaTela: true } },
    ...(chave !== null && { request: cabecalhoIdempotencia(chave) }),
  });
  const [direcao, definirDirecao] = useState<Direcao>('credito');
  const [valor, definirValor] = useState<number | null>(null);
  const [motivo, definirMotivo] = useState('');
  const [validar, definirValidar] = useState(false);
  const [confirmando, definirConfirmando] = useState(false);
  const [recusa, definirRecusa] = useState<ErroApi | null>(null);

  const saldoAtual = organizacao.saldo.disponivelCentavos;
  const valorComSinal = (valor ?? 0) * (direcao === 'debito' ? -1 : 1);
  const erroValor =
    (validar ? erroDoValor(esquemaValorAjuste, valor) : undefined) ??
    recusa?.errosPorCampo.valorCentavos;
  const erroMotivo = (validar ? erroDoMotivo(motivo) : undefined) ?? erroDoMotivoNaApi(recusa);
  const erroGeral = recusa !== null && erroDoMotivoNaApi(recusa) === undefined ? recusa : null;
  const textoAcao = `${direcao === 'debito' ? 'Debitar' : 'Creditar'} ${formatarDinheiro(valor ?? 0)}`;

  function limpar() {
    definirDirecao('credito');
    definirValor(null);
    definirMotivo('');
    definirValidar(false);
    definirConfirmando(false);
    definirRecusa(null);
    ajustar.reset();
    descartar();
  }

  function fechar() {
    limpar();
    aoFechar();
  }

  function continuar() {
    definirValidar(true);
    if (
      erroDoValor(esquemaValorAjuste, valor) !== undefined ||
      erroDoMotivo(motivo) !== undefined
    ) {
      return;
    }
    definirRecusa(null);
    ajustar.reset();
    nova();
    definirConfirmando(true);
  }

  function voltarAoFormulario() {
    definirConfirmando(false);
    ajustar.reset();
    descartar();
  }

  function confirmar() {
    ajustar.mutate(
      {
        organizacaoId: organizacao.id,
        data: { valorCentavos: valorComSinal, motivo: motivo.trim() },
      },
      {
        onSuccess: (resultado) => {
          void queryClient.invalidateQueries({
            queryKey: getObterOrganizacaoPlataformaQueryKey(organizacao.id),
          });
          void queryClient.invalidateQueries({
            queryKey: getListarLancamentosOrganizacaoPlataformaQueryKey(organizacao.id),
          });
          exibirToast({
            tom: 'sucesso',
            titulo: 'Saldo ajustado',
            descricao: `Saldo disponível: ${formatarDinheiro(resultado.saldoDisponivelCentavos)}.`,
          });
          fechar();
        },
        onError: (erro) => {
          if (ehRecusaDoFormulario(erro)) {
            definirRecusa(erro);
            voltarAoFormulario();
          }
        },
      },
    );
  }

  return (
    <>
      <Modal
        aberto={aberto && !confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) fechar();
        }}
        titulo="Ajustar saldo"
        descricao={`Crédito ou débito manual na carteira de ${organizacao.nome}.`}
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
          <AvisoErroApi erro={erroGeral} focar={erroGeral !== null} />
          <Segmentado
            rotulo="Tipo de ajuste"
            opcoes={[
              { valor: 'credito', rotulo: 'Crédito' },
              { valor: 'debito', rotulo: 'Débito' },
            ]}
            valor={direcao}
            aoMudar={(proxima: Direcao) => {
              definirDirecao(proxima);
              definirRecusa(null);
            }}
          />
          <CampoFormulario rotulo="Valor" dica="Em reais." erro={erroValor} obrigatorio>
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
              { rotulo: 'Saldo atual', valor: formatarDinheiro(saldoAtual) },
              {
                rotulo: direcao === 'debito' ? 'Débito' : 'Crédito',
                valor: formatarDinheiroComSinal(valorComSinal),
              },
            ]}
            total={{ rotulo: 'Saldo após', valor: formatarDinheiro(saldoAtual + valorComSinal) }}
          />
        </form>
      </Modal>
      <ConfirmacaoAcao
        aberto={aberto && confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) voltarAoFormulario();
        }}
        titulo="Confirmar ajuste de saldo"
        descricao={`${textoAcao} na carteira de ${organizacao.nome}?`}
        rotuloCancelar="Voltar"
        rotuloConfirmar={ajustar.isError ? 'Tentar de novo' : textoAcao}
        variante={direcao === 'debito' ? 'perigo' : 'destaque'}
        carregando={ajustar.isPending}
        aoConfirmar={confirmar}
      >
        <div className="flex flex-col gap-3">
          <ResumoValores
            linhas={[
              { rotulo: 'Saldo atual', valor: formatarDinheiro(saldoAtual) },
              { rotulo: 'Ajuste', valor: formatarDinheiroComSinal(valorComSinal) },
            ]}
            total={{ rotulo: 'Saldo após', valor: formatarDinheiro(saldoAtual + valorComSinal) }}
          />
          <p className="text-[13.5px] break-words">
            <span className="text-texto-2">Motivo: </span>
            {motivo.trim()}
          </p>
          {ajustar.isError && (
            <Aviso tom="erro" codigoRastreio={ajustar.error.rastreio}>
              {ajustar.error.detail}
            </Aviso>
          )}
        </div>
      </ConfirmacaoAcao>
    </>
  );
}
