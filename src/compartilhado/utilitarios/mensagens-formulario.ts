import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form';
import { ErroApi } from '@/compartilhado/api/erro-api';

export const MENSAGEM_CAMPO_PADRAO = 'Confira este campo.';

/** `['servicos', 0, 'titulo']` -> `'servicos.*.titulo'` (índice de lista vira `*`). */
function caminhoDaMensagem(caminho: readonly PropertyKey[]): string {
  return caminho.map((parte) => (typeof parte === 'number' ? '*' : String(parte))).join('.');
}

/**
 * Mensagens em português para o esquema Zod gerado pelo Orval (que não traz texto): um
 * texto por campo, usado em toda falha daquele campo que não tenha mensagem própria
 * (as de `.refine` mantêm a delas). Uso: `zodResolver(esquema, mensagensPorCampo({...}))`.
 * Campo aninhado pode ter texto próprio pelo caminho completo (`redesSociais.site`,
 * `servicos.*.titulo`); sem ele, vale o texto do primeiro segmento.
 */
export function mensagensPorCampo(mensagens: Readonly<Record<string, string>>) {
  return {
    error: (problema: { readonly path?: readonly PropertyKey[] | undefined }) => {
      const caminho = problema.path ?? [];
      return (
        mensagens[caminhoDaMensagem(caminho)] ??
        mensagens[String(caminho[0])] ??
        MENSAGEM_CAMPO_PADRAO
      );
    },
  };
}

/**
 * Põe os `erros[]` do Problem Details (400) nos campos do formulário e foca o primeiro.
 * Devolve `true` se algum erro coube num campo conhecido. `converterCampo` traduz o caminho
 * da API para o nome do campo no formulário (ex.: `dados.contato.email` -> `email`, spec 007);
 * sem ele, o caminho é usado como veio.
 */
export function aplicarErrosDosCampos<Valores extends FieldValues>(
  erro: unknown,
  definirErro: UseFormSetError<Valores>,
  campos: readonly FieldPath<Valores>[],
  converterCampo: (campo: string) => string = (campo) => campo,
): boolean {
  if (!(erro instanceof ErroApi)) return false;
  let aplicou = false;
  for (const { campo, mensagem } of erro.erros) {
    const convertido = converterCampo(campo);
    const alvo = campos.find((nome) => nome === convertido);
    if (alvo === undefined) continue;
    definirErro(alvo, { type: 'api', message: mensagem }, { shouldFocus: !aplicou });
    aplicou = true;
  }
  return aplicou;
}
