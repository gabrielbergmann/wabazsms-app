import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';

export const MENSAGEM_CAMPO_PADRAO = 'Confira este campo.';

/**
 * Mensagens em português para o esquema Zod gerado pelo Orval (que não traz texto): um
 * texto por campo, usado em toda falha daquele campo que não tenha mensagem própria
 * (as de `.refine` mantêm a delas). Uso: `zodResolver(esquema, mensagensPorCampo({...}))`.
 */
export function mensagensPorCampo(mensagens: Readonly<Record<string, string>>) {
  return {
    error: (problema: { readonly path?: readonly PropertyKey[] | undefined }) =>
      mensagens[String(problema.path?.[0])] ?? MENSAGEM_CAMPO_PADRAO,
  };
}

/**
 * Põe os `erros[]` do Problem Details (400) nos campos do formulário e foca o primeiro.
 * Devolve `true` se algum erro coube num campo conhecido.
 */
export function aplicarErrosDosCampos<Valores extends FieldValues>(
  erro: unknown,
  definirErro: UseFormSetError<Valores>,
  campos: readonly FieldPath<Valores>[],
): boolean {
  if (!(erro instanceof ErroApi)) return false;
  let aplicou = false;
  for (const { campo, mensagem } of erro.erros) {
    const alvo = campos.find((nome) => nome === campo);
    if (alvo === undefined) continue;
    definirErro(alvo, { type: 'api', message: mensagem }, { shouldFocus: !aplicou });
    aplicou = true;
  }
  return aplicou;
}
