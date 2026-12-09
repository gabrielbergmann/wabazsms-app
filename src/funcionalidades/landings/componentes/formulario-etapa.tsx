import type { ReactNode, Ref } from 'react';
import type { Landing } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { exibirToast } from '@/compartilhado/ui/toast';
import { ETAPAS_LANDING, type EtapaLanding } from '../dominio/etapas-landing';
import type { AcoesEtapa } from '../hooks/use-formulario-secao';

export const MENSAGEM_RASCUNHO_SALVO = 'Rascunho salvo';

/** Props comuns das etapas de formulário da edição. */
export interface PropsEtapa {
  landing: Landing;
  /** Informa à página se a etapa tem alteração não salva (RF15). */
  informarSujo: (sujo: boolean) => void;
  /** Depois de "Salvar e continuar": a página leva à próxima etapa. */
  aoConcluir: () => void;
  ref?: Ref<AcoesEtapa> | undefined;
}

export interface PropsFormularioEtapa {
  etapa: EtapaLanding;
  salvar: () => Promise<Landing | null>;
  salvando: boolean;
  erroEnvio: unknown;
  aoConcluir: () => void;
  children: ReactNode;
}

/**
 * Moldura de uma etapa (ADR-001): título, aviso do erro geral e as ações "Salvar rascunho"
 * (grava e fica) e "Salvar e continuar" (grava e avança), RF10.
 */
export function FormularioEtapa({
  etapa,
  salvar,
  salvando,
  erroEnvio,
  aoConcluir,
  children,
}: PropsFormularioEtapa) {
  const { titulo, descricao } = ETAPAS_LANDING.find((item) => item.id === etapa) ?? {};

  async function salvarRascunho() {
    if ((await salvar()) !== null) exibirToast({ tom: 'sucesso', titulo: MENSAGEM_RASCUNHO_SALVO });
  }

  async function salvarEContinuar() {
    if ((await salvar()) !== null) aoConcluir();
  }

  return (
    <Cartao titulo={titulo} subtitulo={descricao}>
      <form
        noValidate
        aria-label={titulo}
        onSubmit={(evento) => {
          evento.preventDefault();
          void salvarEContinuar();
        }}
      >
        <fieldset disabled={salvando} className="m-0 min-w-0 border-0 p-0">
          <legend className="sr-only">{titulo}</legend>
          <div className="flex flex-col gap-4">
            <AvisoErroApi erro={erroEnvio} focar />
            {children}
            <div className="flex flex-wrap justify-end gap-2 border-t border-borda pt-4">
              <Botao
                type="button"
                onClick={() => {
                  void salvarRascunho();
                }}
              >
                Salvar rascunho
              </Botao>
              <Botao type="submit" variante="primario" carregando={salvando}>
                Salvar e continuar
              </Botao>
            </div>
          </div>
        </fieldset>
      </form>
    </Cartao>
  );
}
