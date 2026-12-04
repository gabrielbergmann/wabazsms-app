import { MailX, MoreHorizontal, Send, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  useCancelarConvite,
  useListarConvites,
  useReenviarConvite,
} from '@/compartilhado/api/gerado/hooks/convites/convites';
import type { Convite } from '@/compartilhado/api/gerado/modelos';
import { MENSAGEM_ERRO_INESPERADO } from '@/compartilhado/api/mensagens-padrao';
import { situacaoConvite } from '@/compartilhado/dominio/organizacao';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao } from '@/compartilhado/ui/botao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { MenuAcoes, type ItemMenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarData, formatarTempoRelativo } from '@/compartilhado/utilitarios/datas';
import { estadoMudou } from '../dominio/erros-equipe';
import type { FiltrosEquipe } from '../esquemas/filtros-equipe';
import { useAtualizarEquipe } from '../hooks/use-atualizar-equipe';
import { TAMANHO_PAGINA_EQUIPE } from './aba-membros';

export const MENSAGEM_CONVITE_REENVIADO = 'Convite reenviado.';
export const MENSAGEM_CONVITE_CANCELADO = 'Convite cancelado.';

const OPCOES_SITUACAO = Object.entries(situacaoConvite).map(([valor, { rotulo }]) => ({
  valor,
  rotulo,
}));

function toastDeErro(erro: unknown) {
  const apiErro = erro instanceof ErroApi ? erro : null;
  exibirToast({
    tom: 'erro',
    titulo: apiErro?.detail ?? MENSAGEM_ERRO_INESPERADO,
    codigoRastreio: apiErro?.rastreio,
  });
}

export interface PropsAbaConvites {
  filtros: FiltrosEquipe;
  definirFiltros: (parcial: Partial<FiltrosEquipe>) => void;
  podeGerenciar: boolean;
  /** Abre o "Convidar usuário" a partir do estado vazio. */
  aoConvidar: () => void;
}

/** Aba "Convites" de `/organizacao/equipe` (RF16 a RF20). */
export function AbaConvites({
  filtros,
  definirFiltros,
  podeGerenciar,
  aoConvidar,
}: PropsAbaConvites) {
  const atualizar = useAtualizarEquipe();
  const convites = useListarConvites(
    {
      pagina: filtros.pagina,
      tamanho: TAMANHO_PAGINA_EQUIPE,
      ...(filtros.situacao !== '' && { situacao: filtros.situacao }),
    },
    { query: { meta: { erroTratadoNaTela: true } } },
  );
  const reenviar = useReenviarConvite({ mutation: { meta: { erroTratadoNaTela: true } } });
  const cancelar = useCancelarConvite({ mutation: { meta: { erroTratadoNaTela: true } } });
  const [cancelamento, definirCancelamento] = useState<{
    aberto: boolean;
    convite: Convite | null;
  }>({ aberto: false, convite: null });

  function reenviarConvite(convite: Convite) {
    reenviar.mutate(
      { id: convite.id },
      {
        onSuccess: () => {
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_CONVITE_REENVIADO });
          void atualizar.convites();
        },
        onError: (erro) => {
          toastDeErro(erro);
          if (estadoMudou(erro)) void atualizar.convites();
        },
      },
    );
  }

  function fecharCancelamento() {
    cancelar.reset();
    definirCancelamento((atual) => ({ ...atual, aberto: false }));
  }

  function confirmarCancelamento() {
    const convite = cancelamento.convite;
    if (convite === null) return;
    cancelar.mutate(
      { id: convite.id },
      {
        onSuccess: () => {
          fecharCancelamento();
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_CONVITE_CANCELADO });
          void atualizar.convites();
        },
        onError: (erro) => {
          if (!estadoMudou(erro)) return;
          fecharCancelamento();
          toastDeErro(erro);
          void atualizar.convites();
        },
      },
    );
  }

  function itensDoMenu(convite: Convite): ItemMenuAcoes[] {
    const itens: ItemMenuAcoes[] = [];
    if (convite.situacao === 'PENDENTE' || convite.situacao === 'EXPIRADO') {
      itens.push({
        rotulo: 'Reenviar convite',
        icone: <Send aria-hidden="true" size={15} />,
        desabilitado: reenviar.isPending,
        aoSelecionar: () => {
          reenviarConvite(convite);
        },
      });
    }
    if (convite.situacao === 'PENDENTE') {
      itens.push({
        rotulo: 'Cancelar convite',
        icone: <MailX aria-hidden="true" size={15} />,
        perigo: true,
        aoSelecionar: () => {
          definirCancelamento({ aberto: true, convite });
        },
      });
    }
    return itens;
  }

  const colunas: ColunaTabela<Convite>[] = [
    {
      id: 'email',
      titulo: 'E-mail',
      celula: (convite) => <span className="font-[550]">{convite.email}</span>,
    },
    { id: 'perfil', titulo: 'Perfil', celula: (convite) => rotuloPerfil[convite.perfil] },
    {
      id: 'situacao',
      titulo: 'Situação',
      celula: (convite) => (
        <SeloStatus tom={situacaoConvite[convite.situacao].tom} ponto>
          {situacaoConvite[convite.situacao].rotulo}
        </SeloStatus>
      ),
    },
    {
      id: 'convidadoPor',
      titulo: 'Convidado por',
      ocultarNoCelular: true,
      celula: (convite) => convite.convidadoPor.nome,
    },
    {
      id: 'expiraEm',
      titulo: 'Validade',
      ocultarNoCelular: true,
      celula: (convite) => formatarData(convite.expiraEm),
    },
    {
      id: 'ultimoEnvioEm',
      titulo: 'Último envio',
      ocultarNoCelular: true,
      celula: (convite) => formatarTempoRelativo(convite.ultimoEnvioEm),
    },
  ];
  if (podeGerenciar) {
    colunas.push({
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (convite) => {
        const itens = itensDoMenu(convite);
        if (itens.length === 0) return null;
        return (
          <MenuAcoes
            itens={itens}
            gatilho={
              <Botao
                variante="fantasma"
                tamanho="icone"
                aria-label={`Ações do convite de ${convite.email}`}
              >
                <MoreHorizontal aria-hidden="true" size={16} />
              </Botao>
            }
          />
        );
      },
    });
  }

  const comFiltro = filtros.situacao !== '';

  return (
    <>
      <BarraFiltros>
        <SeletorDropdown
          rotulo="Situação"
          opcoes={OPCOES_SITUACAO}
          valor={filtros.situacao}
          aoMudar={(valor) => {
            definirFiltros({ situacao: valor as FiltrosEquipe['situacao'] });
          }}
        />
      </BarraFiltros>
      {convites.isError ? (
        <div className="p-[18px]">
          <AvisoErroApi erro={convites.error} />
        </div>
      ) : (
        <TabelaDados
          rotulo="Convites da organização"
          colunas={colunas}
          linhas={convites.data?.itens}
          chaveLinha={(convite) => convite.id}
          carregando={convites.isPending}
          paginacao={{
            pagina: filtros.pagina,
            tamanho: TAMANHO_PAGINA_EQUIPE,
            total: convites.data?.total ?? 0,
            aoMudar: (pagina) => {
              definirFiltros({ pagina });
            },
          }}
          vazio={
            comFiltro ? (
              <EstadoVazio
                icone={<UserPlus size={18} />}
                titulo="Nenhum convite com essa situação"
                acao={
                  <Botao
                    onClick={() => {
                      definirFiltros({ situacao: '' });
                    }}
                  >
                    Limpar filtros
                  </Botao>
                }
              />
            ) : (
              <EstadoVazio
                icone={<UserPlus size={18} />}
                titulo="Nenhum convite enviado"
                descricao="Convide pessoas para trabalhar com você nesta organização."
                acao={
                  podeGerenciar ? (
                    <Botao variante="primario" onClick={aoConvidar}>
                      Convidar usuário
                    </Botao>
                  ) : undefined
                }
              />
            )
          }
        />
      )}
      <ConfirmacaoAcao
        aberto={cancelamento.aberto && cancelamento.convite !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) fecharCancelamento();
        }}
        titulo="Cancelar convite?"
        descricao={
          cancelamento.convite === null ? undefined : (
            <>
              O link enviado para <b>{cancelamento.convite.email}</b> deixará de funcionar.
            </>
          )
        }
        rotuloConfirmar="Cancelar convite"
        rotuloCancelar="Voltar"
        variante="perigo"
        carregando={cancelar.isPending}
        aoConfirmar={confirmarCancelamento}
      >
        {cancelar.isError ? <AvisoErroApi erro={cancelar.error} focar /> : undefined}
      </ConfirmacaoAcao>
    </>
  );
}
