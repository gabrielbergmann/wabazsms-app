import { z } from 'zod';
import {
  verificarSegundoFatorBodyCodigoRecuperacaoRegExp,
  verificarSegundoFatorBodyCodigoRegExp,
} from '@/compartilhado/api/gerado/zod/autenticacao/autenticacao.zod';
import type { CodigoDoisFatoresEntrada } from '@/compartilhado/api/gerado/modelos';

/** Formas de provar o segundo fator (login e desativação da 2FA, spec 002 RF22 e RF33). */
export type ModoCodigoDoisFatores = 'aplicativo' | 'recuperacao';

export const OPCOES_MODO_CODIGO = [
  { valor: 'aplicativo', rotulo: 'Código do aplicativo' },
  { valor: 'recuperacao', rotulo: 'Código de recuperação' },
] as const satisfies readonly { valor: ModoCodigoDoisFatores; rotulo: string }[];

export const MENSAGEM_CODIGO_APLICATIVO = 'Informe os 6 números do aplicativo autenticador.';
export const MENSAGEM_CODIGO_RECUPERACAO =
  'Informe um código de recuperação no formato XXXXX-XXXXX.';

/** Código do aplicativo: 6 dígitos (regra do contrato gerado). */
export const esquemaCodigoAplicativo = z
  .string()
  .trim()
  .regex(verificarSegundoFatorBodyCodigoRegExp, MENSAGEM_CODIGO_APLICATIVO);

/** Campo único `codigo`, validado conforme o modo escolhido. */
export const esquemaCodigoDoisFatores = z
  .object({ modo: z.enum(['aplicativo', 'recuperacao']), codigo: z.string().trim() })
  .superRefine((valores, contexto) => {
    const valido =
      valores.modo === 'aplicativo'
        ? verificarSegundoFatorBodyCodigoRegExp.test(valores.codigo)
        : verificarSegundoFatorBodyCodigoRecuperacaoRegExp.test(valores.codigo);
    if (valido) return;
    contexto.addIssue({
      code: 'custom',
      path: ['codigo'],
      message:
        valores.modo === 'aplicativo' ? MENSAGEM_CODIGO_APLICATIVO : MENSAGEM_CODIGO_RECUPERACAO,
    });
  });

export type ValoresCodigoDoisFatores = z.infer<typeof esquemaCodigoDoisFatores>;

/** Corpo da API: `codigo` ou `codigoRecuperacao` (este em maiúsculas; a API não diferencia). */
export function corpoCodigoDoisFatores(
  valores: ValoresCodigoDoisFatores,
): CodigoDoisFatoresEntrada {
  return valores.modo === 'aplicativo'
    ? { codigo: valores.codigo.trim() }
    : { codigoRecuperacao: valores.codigo.trim().toUpperCase() };
}

/** Atributos do campo do código conforme o modo (teclado numérico e preenchimento único). */
export function atributosCampoCodigo(modo: ModoCodigoDoisFatores) {
  return modo === 'aplicativo'
    ? {
        inputMode: 'numeric' as const,
        autoComplete: 'one-time-code',
        maxLength: 6,
        placeholder: '000000',
      }
    : {
        inputMode: 'text' as const,
        autoComplete: 'off',
        maxLength: 11,
        placeholder: 'XXXXX-XXXXX',
        autoCapitalize: 'characters',
        spellCheck: false,
      };
}

/** 403 de 2FA obrigatória: o da spec 003 da API e o da spec 010 (RF44 da spec 002). */
export const CODIGOS_SEGUNDO_FATOR_OBRIGATORIO: readonly string[] = [
  'ACESSO_SEGUNDO_FATOR_OBRIGATORIO',
  'IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO',
];

export const ROTULO_ATIVAR_SEGUNDO_FATOR = 'Ativar verificação em duas etapas';

/** Destino da orientação de 2FA obrigatória (RF41, RF44 da spec 002), voltando depois a `caminho`. */
export function caminhoSegundoFatorObrigatorio(caminho: string): string {
  return `/conta/seguranca?obrigatoria=1&voltar=${encodeURIComponent(caminho)}`;
}
