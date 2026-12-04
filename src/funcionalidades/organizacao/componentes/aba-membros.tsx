import { MoreHorizontal, UserCheck, UserMinus, UserRoundCog, UserX, Users } from 'lucide-react';
import { useState } from 'react';
import { useListarMembros } from '@/compartilhado/api/gerado/hooks/membros/membros';
import type { Membro } from '@/compartilhado/api/gerado/modelos';
import { statusMembro } from '@/compartilhado/dominio/organizacao';
import { PERFIS_ORGANIZACAO, rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { Avatar } from '@/compartilhado/ui/avatar';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao } from '@/compartilhado/ui/botao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { MenuAcoes, type ItemMenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarData, formatarTempoRelativo } from '@/compartilhado/utilitarios/datas';
import type { FiltrosEquipe } from '../esquemas/filtros-equipe';
import { DialogoAcaoMembro, type PedidoAcaoMembro } from './dialogo-acao-membro';
import { DialogoAlterarPerfil } from './dialogo-alterar-perfil';

export const TAMANHO_PAGINA_EQUIPE = 20;

const OPCOES_STATUS = Object.entries(statusMembro).map(([valor, { rotulo }]) => ({
  valor,
  rotulo,
}));
const OPCOES_PERFIL = PERFIS_ORGANIZACAO.map((perfil) => ({
  valor: perfil,
  rotulo: rotuloPerfil[perfil],
}));

export interface PropsAbaMembros {
  filtros: FiltrosEquipe;
  definirFiltros: (parcial: Partial<FiltrosEquipe>) => void;
  /** Mostra as ações só com `equipe:gerenciar` na sessão. */
  podeGerenciar: boolean;
}

/** Aba "Membros" de `/organizacao/equipe` (RF10 a RF15). */
export function AbaMembros({ filtros, definirFiltros, podeGerenciar }: PropsAbaMembros) {
  const membros = useListarMembros(
    {
      pagina: filtros.pagina,
      tamanho: TAMANHO_PAGINA_EQUIPE,
      ...(filtros.status !== '' && { status: filtros.status }),
      ...(filtros.perfil !== '' && { perfil: filtros.perfil }),
    },
    { query: { meta: { erroTratadoNaTela: true } } },
  );
  const [perfilDe, definirPerfilDe] = useState<{ aberto: boolean; membro: Membro | null }>({
    aberto: false,
    membro: null,
  });
  const [acao, definirAcao] = useState<{ aberto: boolean; pedido: PedidoAcaoMembro | null }>({
    aberto: false,
    pedido: null,
  });

  function itensDoMenu(membro: Membro): ItemMenuAcoes[] {
    const pedir = (pedido: PedidoAcaoMembro['acao']) => () => {
      definirAcao({ aberto: true, pedido: { acao: pedido, membro } });
    };
    return [
      {
        rotulo: 'Alterar perfil',
        icone: <UserRoundCog aria-hidden="true" size={15} />,
        aoSelecionar: () => {
          definirPerfilDe({ aberto: true, membro });
        },
      },
      { tipo: 'separador' },
      membro.status === 'ATIVO'
        ? {
            rotulo: 'Desativar acesso',
            icone: <UserMinus aria-hidden="true" size={15} />,
            aoSelecionar: pedir('desativar'),
          }
        : {
            rotulo: 'Reativar acesso',
            icone: <UserCheck aria-hidden="true" size={15} />,
            aoSelecionar: pedir('reativar'),
          },
      {
        rotulo: 'Remover da organização',
        icone: <UserX aria-hidden="true" size={15} />,
        perigo: true,
        aoSelecionar: pedir('remover'),
      },
    ];
  }

  const colunas: ColunaTabela<Membro>[] = [
    {
      id: 'nome',
      titulo: 'Nome',
      celula: (membro) => (
        <span className="flex items-center gap-2.5">
          <Avatar nome={membro.nome} />
          <span className="min-w-0">
            <span className="block font-[550]">
              {membro.nome}
              {membro.voce && <span className="font-normal text-texto-3"> (você)</span>}
            </span>
            <span className="block text-[12.5px] text-texto-2">{membro.email}</span>
          </span>
        </span>
      ),
    },
    { id: 'perfil', titulo: 'Perfil de acesso', celula: (membro) => rotuloPerfil[membro.perfil] },
    {
      id: 'criadoEm',
      titulo: 'Entrada',
      ocultarNoCelular: true,
      celula: (membro) => formatarData(membro.criadoEm),
    },
    {
      id: 'ultimoAcessoEm',
      titulo: 'Último acesso',
      ocultarNoCelular: true,
      celula: (membro) =>
        membro.ultimoAcessoEm === null ? '—' : formatarTempoRelativo(membro.ultimoAcessoEm),
    },
    {
      id: 'status',
      titulo: 'Status',
      celula: (membro) => (
        <SeloStatus tom={statusMembro[membro.status].tom} ponto>
          {statusMembro[membro.status].rotulo}
        </SeloStatus>
      ),
    },
  ];
  if (podeGerenciar) {
    colunas.push({
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (membro) => (
        <MenuAcoes
          itens={itensDoMenu(membro)}
          gatilho={
            <Botao variante="fantasma" tamanho="icone" aria-label={`Ações de ${membro.nome}`}>
              <MoreHorizontal aria-hidden="true" size={16} />
            </Botao>
          }
        />
      ),
    });
  }

  const comFiltro = filtros.status !== '' || filtros.perfil !== '';

  return (
    <>
      <BarraFiltros>
        <SeletorDropdown
          rotulo="Status"
          opcoes={OPCOES_STATUS}
          valor={filtros.status}
          aoMudar={(valor) => {
            definirFiltros({ status: valor as FiltrosEquipe['status'] });
          }}
        />
        <SeletorDropdown
          rotulo="Perfil"
          opcoes={OPCOES_PERFIL}
          valor={filtros.perfil}
          aoMudar={(valor) => {
            definirFiltros({ perfil: valor as FiltrosEquipe['perfil'] });
          }}
        />
      </BarraFiltros>
      {membros.isError ? (
        <div className="p-[18px]">
          <AvisoErroApi erro={membros.error} />
        </div>
      ) : (
        <TabelaDados
          rotulo="Membros da organização"
          colunas={colunas}
          linhas={membros.data?.itens}
          chaveLinha={(membro) => membro.id}
          carregando={membros.isPending}
          paginacao={{
            pagina: filtros.pagina,
            tamanho: TAMANHO_PAGINA_EQUIPE,
            total: membros.data?.total ?? 0,
            aoMudar: (pagina) => {
              definirFiltros({ pagina });
            },
          }}
          vazio={
            <EstadoVazio
              icone={<Users size={18} />}
              titulo={comFiltro ? 'Nenhum membro com esses filtros' : 'Nenhum membro'}
              acao={
                comFiltro ? (
                  <Botao
                    onClick={() => {
                      definirFiltros({ status: '', perfil: '' });
                    }}
                  >
                    Limpar filtros
                  </Botao>
                ) : undefined
              }
            />
          }
        />
      )}
      <DialogoAlterarPerfil
        aberto={perfilDe.aberto}
        membro={perfilDe.membro}
        aoFechar={() => {
          definirPerfilDe((atual) => ({ ...atual, aberto: false }));
        }}
      />
      <DialogoAcaoMembro
        aberto={acao.aberto}
        pedido={acao.pedido}
        aoFechar={() => {
          definirAcao((atual) => ({ ...atual, aberto: false }));
        }}
      />
    </>
  );
}
