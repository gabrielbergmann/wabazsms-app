import { useId, useState } from 'react';
import { useAlterarPerfilMembro } from '@/compartilhado/api/gerado/hooks/membros/membros';
import type { Membro, MembroPerfil } from '@/compartilhado/api/gerado/modelos';
import { descricaoPerfil, PERFIS_ORGANIZACAO, rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Escolha, GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Modal } from '@/compartilhado/ui/modal';
import { exibirToast } from '@/compartilhado/ui/toast';
import { estadoMudou } from '../dominio/erros-equipe';
import { useAtualizarEquipe } from '../hooks/use-atualizar-equipe';

export const MENSAGEM_PERFIL_ATUALIZADO = 'Perfil de acesso atualizado.';

export interface PropsDialogoAlterarPerfil {
  aberto: boolean;
  /** Último membro escolhido (continua preenchido enquanto o diálogo fecha). */
  membro: Membro | null;
  aoFechar: () => void;
}

/** "Alterar perfil" (RF11, RF14): o 422 do último Admin fica no diálogo. */
export function DialogoAlterarPerfil({ aberto, membro, aoFechar }: PropsDialogoAlterarPerfil) {
  const idFormulario = useId();
  const atualizar = useAtualizarEquipe();
  // `null` = ainda no perfil atual do membro.
  const [escolhido, definirEscolhido] = useState<MembroPerfil | null>(null);
  const alterar = useAlterarPerfilMembro({ mutation: { meta: { erroTratadoNaTela: true } } });
  const perfil = escolhido ?? membro?.perfil ?? null;

  function fechar() {
    definirEscolhido(null);
    alterar.reset();
    aoFechar();
  }

  function salvar() {
    if (membro === null || perfil === null) return;
    if (perfil === membro.perfil) {
      fechar();
      return;
    }
    alterar.mutate(
      { id: membro.id, data: { perfil } },
      {
        onSuccess: () => {
          fechar();
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_PERFIL_ATUALIZADO });
          void atualizar.membros(membro.voce);
        },
        onError: (erro) => {
          if (!estadoMudou(erro)) return;
          fechar();
          exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
          void atualizar.membros();
        },
      },
    );
  }

  return (
    <Modal
      aberto={aberto && membro !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) fechar();
      }}
      titulo="Alterar perfil de acesso"
      descricao={membro === null ? undefined : `${membro.nome} (${membro.email})`}
      bloquearFechamento={alterar.isPending}
      rodape={
        <>
          <Botao disabled={alterar.isPending} onClick={fechar}>
            Cancelar
          </Botao>
          <Botao
            type="submit"
            form={idFormulario}
            variante="primario"
            carregando={alterar.isPending}
          >
            Salvar perfil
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
          salvar();
        }}
      >
        <AvisoErroApi erro={alterar.error} focar />
        <GrupoEscolha legenda="Perfil de acesso" ocultarLegenda>
          {PERFIS_ORGANIZACAO.map((opcao) => (
            <Escolha
              key={opcao}
              nome={`${idFormulario}-perfil`}
              valor={opcao}
              selecionada={perfil === opcao}
              aoSelecionar={() => {
                definirEscolhido(opcao);
              }}
              titulo={rotuloPerfil[opcao]}
              descricao={descricaoPerfil[opcao]}
              desabilitada={alterar.isPending}
            />
          ))}
        </GrupoEscolha>
      </form>
    </Modal>
  );
}
