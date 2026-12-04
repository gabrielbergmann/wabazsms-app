import { useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronsUpDown } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useTrocarOrganizacaoAtiva } from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { statusOrganizacao } from '@/compartilhado/dominio/organizacao';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { MenuAcoes, type ItemMenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { exibirToast } from '@/compartilhado/ui/toast';

/**
 * `.org-switch`: organização ativa e troca de organização (RF14 da spec 001; RF01 e RF02 da
 * spec 005: selo "Bloqueada" e 404 quando o vínculo acabou).
 */
export function SeletorOrganizacao() {
  const sessao = useSessao();
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const trocar = useTrocarOrganizacaoAtiva({
    mutation: {
      onSuccess: async (sessao) => {
        // Todo dado pertence a uma organização: nada da anterior pode aparecer. A sessão
        // devolvida já é a da organização nova (sem nova chamada a GET /v1/sessao).
        queryClient.clear();
        queryClient.setQueryData(chaveSessao(), sessao);
        await navegar('/');
      },
      meta: { erroTratadoNaTela: true },
      onError: async (erro) => {
        exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
        // O vínculo acabou: a lista de organizações da sessão mudou (RF02 da 005).
        if (erro.codigo === 'ORGANIZACAO_NAO_ENCONTRADA') {
          await queryClient.invalidateQueries({ queryKey: chaveSessao() });
        }
      },
    },
  });

  if (sessao === undefined) return null;
  const ativa = sessao.organizacaoAtiva;
  const plataforma = sessao.usuario.perfilPlataforma;
  const nome = ativa?.nome ?? 'Plataforma';
  const sub = ativa
    ? rotuloPerfil[ativa.perfil]
    : plataforma !== null
      ? rotuloPerfil[plataforma]
      : 'Sem organização';

  const itens: ItemMenuAcoes[] = [
    { tipo: 'titulo', rotulo: 'Organizações' },
    ...sessao.organizacoes.map((organizacao): ItemMenuAcoes => ({
      rotulo: organizacao.nome,
      icone: <Building2 aria-hidden="true" size={15} />,
      detalhe:
        organizacao.status === 'BLOQUEADA' ? (
          <span className="flex items-center gap-1.5">
            {rotuloPerfil[organizacao.perfil]}
            <SeloStatus tom={statusOrganizacao.BLOQUEADA.tom}>
              {statusOrganizacao.BLOQUEADA.rotulo}
            </SeloStatus>
          </span>
        ) : (
          rotuloPerfil[organizacao.perfil]
        ),
      marcado: organizacao.id === ativa?.id,
      desabilitado: trocar.isPending,
      aoSelecionar: () => {
        if (organizacao.id !== ativa?.id)
          trocar.mutate({ data: { organizacaoId: organizacao.id } });
      },
    })),
  ];

  return (
    <MenuAcoes
      alinhamento="start"
      className="w-56"
      itens={itens}
      gatilho={
        <button
          type="button"
          aria-label={`Organização: ${nome}. Trocar de organização`}
          className="flex w-full items-center gap-2.5 rounded-padrao border-0 bg-transparent px-2 py-1.5 text-left hover:bg-superficie-3"
        >
          <span
            aria-hidden="true"
            className="grid size-[26px] shrink-0 place-items-center rounded-logo bg-logo text-texto-inverso"
          >
            <Check size={15} strokeWidth={3} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] leading-[1.2] font-semibold">{nome}</span>
            <span className="block truncate text-[11.5px] text-texto-3">{sub}</span>
          </span>
          <ChevronsUpDown aria-hidden="true" size={14} className="text-texto-3" />
        </button>
      }
    />
  );
}
