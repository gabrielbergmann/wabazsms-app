import { usePermissao } from '@/compartilhado/hooks/use-permissao';

/**
 * Ações de escrita da plataforma (RF04, ADR-001): cada botão aparece só com a permissão que a
 * API devolveu em `usuario.permissoesPlataforma`. O Suporte (só `plataforma:ler`) não vê nenhum.
 */
export function usePermissaoPlataforma() {
  const { podeNaApi } = usePermissao();
  return {
    /** Provedores, preços e cotação. */
    configurar: podeNaApi('plataforma:configurar'),
    /** Ajuste de saldo e estorno. */
    financeiro: podeNaApi('plataforma:financeiro'),
    /** Bloquear, desbloquear e retirar landing. */
    moderar: podeNaApi('plataforma:moderar'),
  };
}
