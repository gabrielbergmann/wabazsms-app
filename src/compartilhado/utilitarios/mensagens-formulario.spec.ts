import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  aplicarErrosDosCampos,
  MENSAGEM_CAMPO_PADRAO,
  mensagensPorCampo,
} from './mensagens-formulario';

describe('mensagens de formulário', () => {
  it('mensagensPorCampo troca o texto padrão do Zod pelo do campo', () => {
    const esquema = z.object({
      email: z.email(),
      idade: z.number(),
      apelido: z.string().min(2, 'próprio'),
    });
    const resultado = esquema.safeParse(
      { email: 'x', idade: 'a', apelido: 'a' },
      mensagensPorCampo({ email: 'E-mail inválido.' }),
    );
    expect(resultado.error?.issues.map((problema) => problema.message)).toEqual([
      'E-mail inválido.',
      MENSAGEM_CAMPO_PADRAO,
      'próprio',
    ]);
  });

  it('mensagensPorCampo aceita o caminho completo de campo aninhado (spec 007)', () => {
    const esquema = z.object({
      redes: z.object({ site: z.url(), outro: z.string() }),
      servicos: z.array(z.object({ titulo: z.string().min(1) })),
    });
    const resultado = esquema.safeParse(
      { redes: { site: 'x', outro: 1 }, servicos: [{ titulo: '' }] },
      mensagensPorCampo({
        'redes.site': 'Site inválido.',
        redes: 'Rede inválida.',
        'servicos.*.titulo': 'Informe o título.',
      }),
    );
    expect(resultado.error?.issues.map((problema) => problema.message)).toEqual([
      'Site inválido.',
      'Rede inválida.',
      'Informe o título.',
    ]);
  });

  it('aplicarErrosDosCampos põe os erros[] nos campos conhecidos e foca o primeiro', () => {
    const definirErro = vi.fn();
    const erro = new ErroApi({
      status: 400,
      codigo: 'VALIDACAO',
      detail: 'Confira os campos.',
      erros: [
        { campo: 'outro', mensagem: 'ignorado' },
        { campo: 'email', mensagem: 'E-mail ruim.' },
        { campo: 'senha', mensagem: 'Senha ruim.' },
      ],
    });
    expect(aplicarErrosDosCampos(erro, definirErro, ['email', 'senha'])).toBe(true);
    expect(definirErro).toHaveBeenNthCalledWith(
      1,
      'email',
      { type: 'api', message: 'E-mail ruim.' },
      { shouldFocus: true },
    );
    expect(definirErro).toHaveBeenNthCalledWith(
      2,
      'senha',
      { type: 'api', message: 'Senha ruim.' },
      { shouldFocus: false },
    );
  });

  it('aplicarErrosDosCampos converte o caminho da API antes de procurar o campo', () => {
    const definirErro = vi.fn();
    const erro = new ErroApi({
      status: 400,
      codigo: 'VALIDACAO',
      detail: 'Confira os campos.',
      erros: [{ campo: 'dados.contato.email', mensagem: 'E-mail ruim.' }],
    });
    expect(
      aplicarErrosDosCampos(erro, definirErro, ['email'], (campo) =>
        campo.replace('dados.contato.', ''),
      ),
    ).toBe(true);
    expect(definirErro).toHaveBeenCalledWith(
      'email',
      { type: 'api', message: 'E-mail ruim.' },
      { shouldFocus: true },
    );
  });

  it('sem erros de campo, devolve falso', () => {
    const definirErro = vi.fn();
    expect(aplicarErrosDosCampos(new Error('x'), definirErro, ['email'])).toBe(false);
    expect(
      aplicarErrosDosCampos(new ErroApi({ status: 401, codigo: 'X', detail: 'y' }), definirErro, [
        'email',
      ]),
    ).toBe(false);
    expect(definirErro).not.toHaveBeenCalled();
  });
});
