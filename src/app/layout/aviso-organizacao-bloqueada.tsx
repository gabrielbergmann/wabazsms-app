import { organizacaoAtivaBloqueada } from '@/compartilhado/dominio/organizacao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Aviso } from '@/compartilhado/ui/aviso';

export const MENSAGEM_ORGANIZACAO_BLOQUEADA =
  'Esta organização está bloqueada. Fale com o suporte.';

/** RF03 da spec 005: aviso fixo enquanto a organização ativa estiver bloqueada. */
export function AvisoOrganizacaoBloqueada() {
  const sessao = useSessao();
  if (!organizacaoAtivaBloqueada(sessao)) return null;
  return (
    <Aviso tom="erro" className="mb-5">
      {MENSAGEM_ORGANIZACAO_BLOQUEADA}
    </Aviso>
  );
}
