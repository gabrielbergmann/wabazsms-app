import { z } from 'zod';
import {
  CadastrarBody,
  EntrarBody,
  EsqueciSenhaBody,
  RedefinirSenhaBody,
} from '@/compartilhado/api/gerado/zod/autenticacao/autenticacao.zod';
import { CompletarCadastroBody } from '@/compartilhado/api/gerado/zod/conta/conta.zod';
import {
  documentoValido,
  MENSAGEM_DOCUMENTO_INVALIDO,
} from '@/compartilhado/utilitarios/documento';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';

/**
 * Esquemas dos formulários de acesso: partem do corpo gerado pelo Orval (sem o token do
 * Turnstile, que vem do widget) e só acrescentam o que o contrato não expressa (RF09).
 */

export { MENSAGEM_DOCUMENTO_INVALIDO };
export const MENSAGEM_SENHA_IGUAL_EMAIL = 'A senha não pode ser igual ao e-mail.';
export const MENSAGEM_SENHAS_DIFERENTES = 'As senhas não conferem.';

/** Mensagens em português para as falhas dos esquemas gerados (que vêm sem texto). */
export const mensagensAcesso = mensagensPorCampo({
  nome: 'Informe seu nome, com 2 a 120 caracteres.',
  email: 'Informe um e-mail válido, como nome@empresa.com.br.',
  senha: 'Informe sua senha.',
  novaSenha: 'A senha precisa ter de 12 a 128 caracteres.',
  confirmacao: 'Repita a nova senha.',
  documento: 'Informe um CPF ou CNPJ válido.',
});

export const mensagensCadastro = mensagensPorCampo({
  nome: 'Informe seu nome, com 2 a 120 caracteres.',
  email: 'Informe um e-mail válido, como nome@empresa.com.br.',
  senha: 'A senha precisa ter de 12 a 128 caracteres.',
  documento: 'Informe um CPF ou CNPJ válido.',
});

const documentoComDigitos = CadastrarBody.shape.documento.refine(
  documentoValido,
  MENSAGEM_DOCUMENTO_INVALIDO,
);

export const esquemaEntrar = EntrarBody.omit({ tokenTurnstile: true });
export type ValoresEntrar = z.infer<typeof esquemaEntrar>;

export const esquemaCadastro = CadastrarBody.omit({ tokenTurnstile: true, tokenConvite: true })
  .extend({ documento: documentoComDigitos })
  .refine((valores) => valores.senha.trim().toLowerCase() !== valores.email.trim().toLowerCase(), {
    path: ['senha'],
    error: MENSAGEM_SENHA_IGUAL_EMAIL,
  });
export type ValoresCadastro = z.infer<typeof esquemaCadastro>;

export const esquemaEsqueciSenha = EsqueciSenhaBody.omit({ tokenTurnstile: true });
export type ValoresEsqueciSenha = z.infer<typeof esquemaEsqueciSenha>;

export const esquemaRedefinirSenha = RedefinirSenhaBody.pick({ novaSenha: true })
  .extend({ confirmacao: z.string().min(1) })
  .refine((valores) => valores.novaSenha === valores.confirmacao, {
    path: ['confirmacao'],
    error: MENSAGEM_SENHAS_DIFERENTES,
  });
export type ValoresRedefinirSenha = z.infer<typeof esquemaRedefinirSenha>;

export const esquemaCompletarCadastro = CompletarCadastroBody.extend({
  documento: CompletarCadastroBody.shape.documento.refine(
    documentoValido,
    MENSAGEM_DOCUMENTO_INVALIDO,
  ),
});
export type ValoresCompletarCadastro = z.infer<typeof esquemaCompletarCadastro>;
