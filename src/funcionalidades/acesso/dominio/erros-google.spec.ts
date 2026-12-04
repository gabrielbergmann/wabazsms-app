import { describe, expect, it } from 'vitest';
import { MENSAGEM_ERRO_GOOGLE_PADRAO, mensagemErroGoogle } from './erros-google';

describe('mensagemErroGoogle (RF20)', () => {
  it('traduz os códigos conhecidos', () => {
    expect(mensagemErroGoogle('USUARIO_BLOQUEADO')).toBe(
      'Sua conta está bloqueada. Fale com o suporte.',
    );
    expect(mensagemErroGoogle('GOOGLE_DESATIVADO')).toContain('indisponível');
    expect(mensagemErroGoogle('GOOGLE_EMAIL_NAO_VERIFICADO')).toContain('não está verificado');
    expect(mensagemErroGoogle('GOOGLE_FALHOU')).toBe(MENSAGEM_ERRO_GOOGLE_PADRAO);
  });

  it('nunca mostra o texto do parâmetro', () => {
    expect(mensagemErroGoogle('<script>alert(1)</script>')).toBe(MENSAGEM_ERRO_GOOGLE_PADRAO);
    expect(mensagemErroGoogle('constructor')).toBe(MENSAGEM_ERRO_GOOGLE_PADRAO);
  });

  it('sem parâmetro não há mensagem', () => {
    expect(mensagemErroGoogle(null)).toBeNull();
    expect(mensagemErroGoogle('')).toBeNull();
  });
});
