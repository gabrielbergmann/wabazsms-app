import { useQueryClient } from '@tanstack/react-query';
import { ChevronsUpDown, LogOut, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useSair } from '@/compartilhado/api/gerado/hooks/autenticacao/autenticacao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Avatar } from '@/compartilhado/ui/avatar';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { MenuAcoes } from '@/compartilhado/ui/menu-acoes';

export interface PropsMenuUsuario {
  aoNavegar?: (() => void) | undefined;
}

/** `.user-btn`: avatar, nome e e-mail; "Minha conta" e "Sair" com confirmação (RF15). */
export function MenuUsuario({ aoNavegar }: PropsMenuUsuario) {
  const sessao = useSessao();
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const [confirmarSaida, definirConfirmarSaida] = useState(false);
  const sair = useSair({
    mutation: {
      onSuccess: async () => {
        await navegar('/entrar');
        queryClient.clear();
      },
    },
  });

  if (sessao === undefined) return null;
  const { usuario } = sessao;

  return (
    <>
      <MenuAcoes
        alinhamento="start"
        lado="top"
        className="w-56"
        itens={[
          { tipo: 'titulo', rotulo: usuario.email },
          {
            rotulo: 'Minha conta',
            icone: <UserRound aria-hidden="true" size={15} />,
            aoSelecionar: () => {
              aoNavegar?.();
              void navegar('/conta');
            },
          },
          { tipo: 'separador' },
          {
            rotulo: 'Sair',
            icone: <LogOut aria-hidden="true" size={15} />,
            perigo: true,
            aoSelecionar: () => {
              definirConfirmarSaida(true);
            },
          },
        ]}
        gatilho={
          <button
            type="button"
            aria-label={`Conta de ${usuario.nome}. Abrir menu do usuário`}
            className="flex w-full items-center gap-2.5 rounded-padrao border-0 bg-transparent px-2 py-1.5 text-left hover:bg-superficie-3"
          >
            <Avatar nome={usuario.nome} escuro />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium">{usuario.nome}</span>
              <span className="block truncate text-[11.5px] text-texto-3">{usuario.email}</span>
            </span>
            <ChevronsUpDown aria-hidden="true" size={14} className="text-texto-3" />
          </button>
        }
      />
      <ConfirmacaoAcao
        aberto={confirmarSaida}
        aoMudarAberto={definirConfirmarSaida}
        titulo="Sair da conta?"
        descricao="Você vai precisar entrar de novo para usar o WabazSMS."
        rotuloConfirmar="Sair"
        variante="perigo"
        carregando={sair.isPending}
        aoConfirmar={() => {
          sair.mutate();
        }}
      />
    </>
  );
}
