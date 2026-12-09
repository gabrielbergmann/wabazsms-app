import { useState, type Ref } from 'react';
import { useVerificarSlugLanding } from '@/compartilhado/api/gerado/hooks/landings/landings';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Entrada } from '@/compartilhado/ui/entrada';
import { MOTIVOS_SLUG, TEXTO_SLUG_DISPONIVEL } from '../dominio/regras-landing';

export interface PropsCampoSlug {
  nome: string;
  valor: string;
  aoMudar: (valor: string) => void;
  aoSair: () => void;
  ref?: Ref<HTMLInputElement>;
  /** Erro do esquema ou da API (tem prioridade sobre a verificação). */
  erro?: string | undefined;
  /** Slug já gravado na landing: não é verificado de novo (a API diria "em uso"). */
  slugAtual?: string | null;
}

/**
 * Endereço da landing (RF06, RF12): ao sair do campo, consulta
 * `GET /v1/landings/verificar-slug` e mostra se está disponível ou o motivo devolvido.
 */
export function CampoSlug({
  nome,
  valor,
  aoMudar,
  aoSair,
  ref,
  erro,
  slugAtual = null,
}: PropsCampoSlug) {
  const [slugVerificado, definirSlugVerificado] = useState('');
  const verificar = slugVerificado !== '' && slugVerificado !== slugAtual;
  const verificacao = useVerificarSlugLanding(
    { slug: slugVerificado },
    { query: { enabled: verificar, meta: { erroTratadoNaTela: true } } },
  );
  const resultado = verificar && slugVerificado === valor.trim() ? verificacao.data : undefined;
  const motivo =
    resultado !== undefined && !resultado.disponivel
      ? MOTIVOS_SLUG[resultado.motivo ?? 'INVALIDO']
      : undefined;
  const dica =
    resultado?.disponivel === true
      ? TEXTO_SLUG_DISPONIVEL
      : 'Opcional. Letras minúsculas, números e hífen; sem ele, a API cria um a partir do nome.';

  return (
    <CampoFormulario rotulo="Endereço (slug)" dica={dica} erro={erro ?? motivo}>
      <Entrada
        name={nome}
        ref={ref}
        value={valor}
        autoComplete="off"
        spellCheck={false}
        placeholder="minha-empresa"
        onChange={(evento) => {
          aoMudar(evento.target.value);
        }}
        onBlur={() => {
          aoSair();
          definirSlugVerificado(valor.trim());
        }}
      />
    </CampoFormulario>
  );
}
