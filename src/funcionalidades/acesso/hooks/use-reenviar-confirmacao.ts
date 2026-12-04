import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useReenviarConfirmacaoEmail } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { exibirToast } from '@/compartilhado/ui/toast';

export const MENSAGEM_REENVIO_FEITO = 'Enviamos um novo link para seu e-mail.';

/** Reenvio do e-mail de confirmação (RF15, RF16): erro fica num aviso na tela. */
export function useReenviarConfirmacao() {
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const [erro, definirErro] = useState<unknown>(null);
  const reenviar = useReenviarConfirmacaoEmail({ mutation: { meta: { erroTratadoNaTela: true } } });

  function executar() {
    definirErro(null);
    reenviar.mutate(undefined, {
      onSuccess: () => {
        exibirToast({ tom: 'sucesso', titulo: MENSAGEM_REENVIO_FEITO });
      },
      onError: (falha) => {
        void (async () => {
          if (falha instanceof ErroApi && falha.codigo === 'IDENTIDADE_EMAIL_JA_CONFIRMADO') {
            await queryClient.invalidateQueries({ queryKey: chaveSessao() });
            await navegar('/');
            return;
          }
          definirErro(falha);
        })();
      },
    });
  }

  return { reenviar: executar, pendente: reenviar.isPending, erro };
}
