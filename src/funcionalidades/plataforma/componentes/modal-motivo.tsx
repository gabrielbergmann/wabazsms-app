import { useId, useState, type ReactNode } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { AreaTexto } from '@/compartilhado/ui/area-texto';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Modal } from '@/compartilhado/ui/modal';
import { erroDoMotivo, MOTIVO_MAXIMO } from '../esquemas/motivo';

/** Código da API para motivo vazio ou fora de 10 a 500 caracteres (ADR-016 da 010 da API). */
export const CODIGO_MOTIVO_OBRIGATORIO = 'PLATAFORMA_MOTIVO_OBRIGATORIO';

/** Mensagem do erro da API que cabe no campo do motivo, se houver. */
export function erroDoMotivoNaApi(erro: unknown): string | undefined {
  if (!(erro instanceof ErroApi)) return undefined;
  if (erro.codigo === CODIGO_MOTIVO_OBRIGATORIO) return erro.detail;
  return erro.errosPorCampo.motivo;
}

export interface PropsModalMotivo {
  aberto: boolean;
  aoFechar: () => void;
  /** Título do modal do motivo, por exemplo "Bloquear organização". */
  titulo: string;
  descricao?: ReactNode;
  tituloConfirmacao: string;
  descricaoConfirmacao: ReactNode;
  /** Texto do botão final, por exemplo "Bloquear". */
  rotuloConfirmar: string;
  /** Ação destrutiva (bloquear, retirar) ou de volta ao normal (desbloquear). */
  variante?: 'perigo' | 'primario';
  enviando: boolean;
  /** Chama a API; rejeita com o erro para o modal mostrá-lo. */
  aoConfirmar: (motivo: string) => Promise<unknown>;
}

/**
 * Motivo de bloquear, desbloquear e retirar (fluxo 6, RF24, RF32): `AreaTexto` de 10 a 500
 * caracteres com contador → `ConfirmacaoAcao` → rota `POST`. Recusa da API volta ao motivo,
 * no campo (motivo inválido) ou num aviso (ex.: `PLATAFORMA_USUARIO_PROTEGIDO`, RF25).
 */
export function ModalMotivo({
  aberto,
  aoFechar,
  titulo,
  descricao,
  tituloConfirmacao,
  descricaoConfirmacao,
  rotuloConfirmar,
  variante = 'perigo',
  enviando,
  aoConfirmar,
}: PropsModalMotivo) {
  const idFormulario = useId();
  const [motivo, definirMotivo] = useState('');
  const [validar, definirValidar] = useState(false);
  const [confirmando, definirConfirmando] = useState(false);
  const [erroApi, definirErroApi] = useState<unknown>(null);

  const erroLocal = validar ? erroDoMotivo(motivo) : undefined;
  const erroCampo = erroLocal ?? erroDoMotivoNaApi(erroApi);
  const erroGeral = erroApi !== null && erroDoMotivoNaApi(erroApi) === undefined ? erroApi : null;

  function fechar() {
    definirMotivo('');
    definirValidar(false);
    definirConfirmando(false);
    definirErroApi(null);
    aoFechar();
  }

  function continuar() {
    definirValidar(true);
    if (erroDoMotivo(motivo) !== undefined) return;
    definirErroApi(null);
    definirConfirmando(true);
  }

  async function confirmar() {
    try {
      await aoConfirmar(motivo.trim());
      fechar();
    } catch (erro) {
      definirErroApi(erro);
      definirConfirmando(false);
    }
  }

  return (
    <>
      <Modal
        aberto={aberto && !confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) fechar();
        }}
        titulo={titulo}
        descricao={descricao}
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
          <CampoFormulario
            rotulo="Motivo"
            dica={`${motivo.trim().length} de ${MOTIVO_MAXIMO} caracteres (mínimo de 10).`}
            erro={erroCampo}
            obrigatorio
          >
            <AreaTexto
              value={motivo}
              maxLength={MOTIVO_MAXIMO}
              autoFocus
              onChange={(evento) => {
                definirMotivo(evento.target.value);
                definirErroApi(null);
              }}
              onBlur={() => {
                if (motivo !== '') definirValidar(true);
              }}
            />
          </CampoFormulario>
        </form>
      </Modal>
      <ConfirmacaoAcao
        aberto={aberto && confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) definirConfirmando(false);
        }}
        titulo={tituloConfirmacao}
        descricao={descricaoConfirmacao}
        rotuloCancelar="Voltar"
        rotuloConfirmar={rotuloConfirmar}
        variante={variante}
        carregando={enviando}
        aoConfirmar={() => void confirmar()}
      >
        <p className="text-[13.5px] break-words">
          <span className="text-texto-2">Motivo: </span>
          {motivo.trim()}
        </p>
      </ConfirmacaoAcao>
    </>
  );
}
