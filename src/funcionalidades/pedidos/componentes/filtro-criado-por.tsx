import { useListarMembros } from '@/compartilhado/api/gerado/hooks/membros/membros';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Segmentado } from '@/compartilhado/ui/segmentado';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';

/** Maior página de `GET /v1/membros` (limite da API). */
export const TAMANHO_MAXIMO_MEMBROS = 100;

export interface PropsFiltroCriadoPor {
  /** `usuarioId` escolhido, ou `''` para todos. */
  valor: string;
  aoMudar: (usuarioId: string) => void;
}

type Modo = 'todos' | 'meus';

/**
 * "Criado por" (RF26, ADR-003): quem gerencia a equipe escolhe o membro na lista de membros;
 * os demais (e o Admin se a lista falhar, por exemplo sem 2FA) têm "Todos" e "Criados por mim".
 */
export function FiltroCriadoPor({ valor, aoMudar }: PropsFiltroCriadoPor) {
  const sessao = useSessao();
  const { podeNaApi } = usePermissao();
  const podeListarMembros = podeNaApi('equipe:gerenciar');
  const membros = useListarMembros(
    { tamanho: TAMANHO_MAXIMO_MEMBROS },
    { query: { enabled: podeListarMembros, meta: { erroTratadoNaTela: true } } },
  );

  if (podeListarMembros && membros.data !== undefined) {
    return (
      <SeletorDropdown
        rotulo="Criado por"
        comBusca
        opcoes={membros.data.itens.map((membro) => ({
          valor: membro.usuarioId,
          rotulo: membro.nome,
        }))}
        valor={valor}
        aoMudar={aoMudar}
      />
    );
  }
  if (podeListarMembros && membros.isPending) return null;

  const meuId = sessao?.usuario.id ?? '';
  return (
    <Segmentado<Modo>
      rotulo="Criado por"
      opcoes={[
        { valor: 'todos', rotulo: 'Todos' },
        { valor: 'meus', rotulo: 'Criados por mim' },
      ]}
      valor={valor !== '' && valor === meuId ? 'meus' : 'todos'}
      aoMudar={(modo) => {
        aoMudar(modo === 'meus' ? meuId : '');
      }}
    />
  );
}
