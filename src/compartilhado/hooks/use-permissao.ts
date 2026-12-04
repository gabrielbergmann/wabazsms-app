import { perfisDaSessao } from '@/compartilhado/dominio/perfis';
import {
  temPermissao,
  temPermissaoApi,
  type Permissao,
  type PermissaoApi,
} from '@/compartilhado/dominio/permissoes';
import { useSessao } from './use-sessao';

/**
 * Diz se o usuário pode ver uma área (`pode`, pelo perfil) ou usar uma ação (`podeNaApi`,
 * pelas permissões da `SessaoAtual`). Esconder não é proteger: a API decide.
 */
export function usePermissao() {
  const sessao = useSessao();
  const perfis = perfisDaSessao(sessao);
  return {
    perfis,
    pode: (permissao: Permissao) => temPermissao(perfis, permissao),
    podeNaApi: (permissao: PermissaoApi) => temPermissaoApi(sessao, permissao),
  };
}
