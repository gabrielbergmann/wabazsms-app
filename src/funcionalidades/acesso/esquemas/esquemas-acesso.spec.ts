import { describe, expect, it } from 'vitest';
import {
  esquemaCadastro,
  esquemaCompletarCadastro,
  esquemaRedefinirSenha,
  MENSAGEM_DOCUMENTO_INVALIDO,
  MENSAGEM_SENHA_IGUAL_EMAIL,
  MENSAGEM_SENHAS_DIFERENTES,
  mensagensCadastro,
} from './esquemas-acesso';

const valido = {
  nome: 'Ana Souza',
  email: 'ana@empresa.com.br',
  senha: 'uma senha bem longa',
  documento: '529.982.247-25',
};

function mensagens(resultado: { success: boolean; error?: { issues: { message: string }[] } }) {
  return resultado.error?.issues.map((problema) => problema.message) ?? [];
}

describe('esquemas de acesso', () => {
  it('cadastro válido passa', () => {
    expect(esquemaCadastro.safeParse(valido).success).toBe(true);
  });

  it('cadastro usa as mensagens por campo em português', () => {
    const resultado = esquemaCadastro.safeParse(
      { ...valido, nome: 'A', senha: 'curta' },
      mensagensCadastro,
    );
    expect(mensagens(resultado)).toEqual([
      'Informe seu nome, com 2 a 120 caracteres.',
      'A senha precisa ter de 12 a 128 caracteres.',
    ]);
  });

  it('documento precisa dos dígitos verificadores certos', () => {
    const resultado = esquemaCadastro.safeParse({ ...valido, documento: '529.982.247-26' });
    expect(mensagens(resultado)).toEqual([MENSAGEM_DOCUMENTO_INVALIDO]);
    expect(esquemaCompletarCadastro.safeParse({ documento: '11.222.333/0001-81' }).success).toBe(
      true,
    );
    expect(mensagens(esquemaCompletarCadastro.safeParse({ documento: '111.111.111-11' }))).toEqual([
      MENSAGEM_DOCUMENTO_INVALIDO,
    ]);
  });

  it('senha não pode ser o próprio e-mail', () => {
    const resultado = esquemaCadastro.safeParse({ ...valido, senha: 'ANA@empresa.com.br' });
    expect(mensagens(resultado)).toEqual([MENSAGEM_SENHA_IGUAL_EMAIL]);
  });

  it('redefinição exige a confirmação igual', () => {
    const resultado = esquemaRedefinirSenha.safeParse({
      novaSenha: 'uma senha bem longa',
      confirmacao: 'outra senha longa',
    });
    expect(mensagens(resultado)).toEqual([MENSAGEM_SENHAS_DIFERENTES]);
  });
});
