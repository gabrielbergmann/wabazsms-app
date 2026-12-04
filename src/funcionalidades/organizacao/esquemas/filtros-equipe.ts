import { z } from 'zod';
import { ConviteSituacao, MembroPerfil, MembroStatus } from '@/compartilhado/api/gerado/modelos';

/** Valor do enum gerado ou vazio (= "Todos" no `SeletorDropdown`); inválido vira vazio. */
function enumOuTodos<Valores extends Readonly<Record<string, string>>>(valores: Valores) {
  return z.union([z.literal(''), z.enum(valores)]).catch('');
}

/**
 * Filtros de `/organizacao/equipe` na URL (`useFiltrosUrl`): aba ativa, filtros da aba
 * Membros (status, perfil), da aba Convites (situação) e a página.
 */
export const esquemaFiltrosEquipe = z.object({
  aba: z.enum(['membros', 'convites']).catch('membros'),
  status: enumOuTodos(MembroStatus),
  perfil: enumOuTodos(MembroPerfil),
  situacao: enumOuTodos(ConviteSituacao),
  pagina: z.coerce.number().int().min(1).catch(1),
});
export type FiltrosEquipe = z.infer<typeof esquemaFiltrosEquipe>;
