import { useMutation } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { verPinAtivacaoWaba } from '@/compartilhado/api/gerado/hooks/meta/meta';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CaixaCodigo } from '@/compartilhado/ui/caixa-codigo';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Modal } from '@/compartilhado/ui/modal';

export const AVISO_AUDITORIA_PIN = 'O acesso ao PIN fica registrado na auditoria.';

/**
 * "Ver PIN" (RF23, RF24): confirma, chama `GET /v1/meta/ativacoes/{id}/pin` e mostra o PIN e
 * o `aviso` num `Modal` com copiar. A leitura é uma ação do usuário (auditada), feita como
 * mutação com `gcTime: 0`: o PIN nunca entra no cache de consultas (que o SSE invalidaria e
 * leria de novo) e some com o `reset()` ao fechar (RNF03).
 */
export function DialogoPin({ idAtivacao }: { idAtivacao: string }) {
  const [confirmando, definirConfirmando] = useState(false);
  const leitura = useMutation({
    mutationFn: (id: string) => verPinAtivacaoWaba(id),
    gcTime: 0,
    meta: { erroTratadoNaTela: true },
  });
  const exibindo = leitura.data !== undefined || leitura.error !== null;

  function fechar() {
    leitura.reset();
  }

  return (
    <>
      <Botao
        tamanho="sm"
        icone={<KeyRound aria-hidden="true" size={14} />}
        onClick={() => {
          definirConfirmando(true);
        }}
      >
        Ver PIN
      </Botao>
      <ConfirmacaoAcao
        aberto={confirmando}
        aoMudarAberto={(aberto) => {
          if (!aberto) definirConfirmando(false);
        }}
        titulo="Ver o PIN de duas etapas?"
        descricao={AVISO_AUDITORIA_PIN}
        rotuloConfirmar="Ver PIN"
        carregando={leitura.isPending}
        aoConfirmar={() => {
          leitura.mutate(idAtivacao, {
            onSettled: () => {
              definirConfirmando(false);
            },
          });
        }}
      />
      <Modal
        aberto={exibindo}
        aoMudarAberto={(aberto) => {
          if (!aberto) fechar();
        }}
        titulo="PIN de duas etapas"
        rodape={
          <Botao variante="primario" onClick={fechar}>
            Entendi
          </Botao>
        }
      >
        {leitura.data !== undefined && (
          <div className="flex flex-col gap-4">
            <CaixaCodigo codigo={leitura.data.pin} rotulo="PIN" rotuloCopiar="Copiar PIN" />
            <Aviso tom="alerta">{leitura.data.aviso}</Aviso>
          </div>
        )}
        {leitura.error !== null && <AvisoErroApi erro={leitura.error} />}
      </Modal>
    </>
  );
}
