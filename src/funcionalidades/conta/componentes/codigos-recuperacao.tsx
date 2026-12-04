import { useState } from 'react';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { BotaoCopiar } from '@/compartilhado/ui/botao-copiar';
import { Caixa } from '@/compartilhado/ui/caixa';
import { Modal } from '@/compartilhado/ui/modal';

export interface PropsCodigosRecuperacao {
  /** Códigos recém-gerados; `null` fecha o modal. */
  codigos: readonly string[] | null;
  /** Descarta os códigos (o chamador apaga da memória) e recarrega a sessão. */
  aoConcluir: () => void;
}

/**
 * Códigos de recuperação exibidos uma única vez (RF31, ADR-014): sem arquivo, sem fechar
 * por clique fora; "Concluir" só depois de marcar que os guardou.
 */
export function CodigosRecuperacao({ codigos, aoConcluir }: PropsCodigosRecuperacao) {
  const [guardou, definirGuardou] = useState(false);
  return (
    <Modal
      aberto={codigos !== null}
      aoMudarAberto={() => undefined}
      bloquearFechamento
      titulo="Guarde seus códigos de recuperação"
      descricao="Cada código vale uma vez e serve para entrar se você perder o celular."
      rodape={
        <Botao
          variante="primario"
          disabled={!guardou}
          onClick={() => {
            definirGuardou(false);
            aoConcluir();
          }}
        >
          Concluir
        </Botao>
      }
    >
      <div className="flex flex-col gap-4">
        <Aviso tom="alerta">
          Estes códigos não aparecem de novo. Guarde-os num gerenciador de senhas ou em lugar
          seguro.
        </Aviso>
        <ul
          aria-label="Códigos de recuperação"
          className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-padrao border border-borda bg-superficie-2 px-4 py-3 font-mono text-[14px] tracking-[0.06em]"
        >
          {codigos?.map((codigo) => (
            <li key={codigo}>{codigo}</li>
          ))}
        </ul>
        <div>
          <BotaoCopiar texto={codigos?.join('\n') ?? ''} rotulo="Copiar todos" />
        </div>
        <Caixa
          marcado={guardou}
          aoMudar={definirGuardou}
          rotulo="Guardei os códigos em lugar seguro"
        />
      </div>
    </Modal>
  );
}
