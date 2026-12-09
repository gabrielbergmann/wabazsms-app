import { describe, expect, it } from 'vitest';
import { landingDeTeste } from '@/testes/landings';
import { corpoContato, esquemaContato, mensagensContato, valoresContato } from './esquema-contato';
import { corpoEmpresa, esquemaEmpresa, mensagensEmpresa, valoresEmpresa } from './esquema-empresa';
import {
  corpoIdentidadeVisual,
  esquemaIdentidadeVisual,
  valoresIdentidadeVisual,
} from './esquema-identidade-visual';
import {
  CAMPOS_INSTITUCIONAL,
  corpoInstitucional,
  esquemaInstitucional,
  mensagensInstitucional,
  valoresInstitucional,
} from './esquema-institucional';
import { corpoLegal, esquemaLegal, valoresLegal } from './esquema-legal';
import { corpoNovaLanding, esquemaNovaLanding, mensagensNovaLanding } from './esquema-nova-landing';
import { esquemaFiltrosLandings, parametrosDaLista } from './filtros-landings';

function mensagens(resultado: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return Object.fromEntries(
    (resultado.error?.issues ?? []).map((problema) => [problema.path.join('.'), problema.message]),
  );
}

describe('esquemas da landing', () => {
  it('empresa: aceita vazio, limpa o CNPJ e manda só o preenchido (RF10, RF11)', () => {
    const valores = esquemaEmpresa.parse({
      ...valoresEmpresa(landingDeTeste()),
      cnpj: '11.222.333/0001-81',
      anoFundacao: '2016',
      razaoSocial: '  ',
    });
    expect(valores.cnpj).toBe('11222333000181');
    expect(corpoEmpresa(valores)).toEqual({
      nomeEmpresa: 'Atlas Comunicação Digital',
      descricao: 'Estratégia digital.',
      cnpj: '11222333000181',
      anoFundacao: 2016,
    });
  });

  it('empresa: recusa CNPJ com dígito errado, ano fora do intervalo e nome curto', () => {
    const resultado = esquemaEmpresa.safeParse(
      {
        ...valoresEmpresa(landingDeTeste()),
        nomeEmpresa: 'A',
        cnpj: '11222333000180',
        anoFundacao: '1700',
      },
      mensagensEmpresa,
    );
    expect(mensagens(resultado)).toEqual({
      nomeEmpresa: 'Informe o nome comercial com 2 a 120 caracteres.',
      cnpj: 'Confira o CNPJ: são 14 números e os dígitos verificadores precisam bater.',
      anoFundacao: 'Informe um ano entre 1800 e o ano atual.',
    });
    expect(
      esquemaEmpresa.safeParse({
        ...valoresEmpresa(landingDeTeste()),
        anoFundacao: String(new Date().getFullYear() + 1),
      }).success,
    ).toBe(false);
  });

  it('empresa: valores a partir da landing com ano', () => {
    const landing = landingDeTeste();
    landing.dados.empresa = { anoFundacao: 2016 };
    expect(valoresEmpresa(landing)).toMatchObject({ anoFundacao: '2016', nomeEmpresa: '' });
  });

  it('contato: telefone só com dígitos, UF e redes sociais só quando houver', () => {
    const base = valoresContato(landingDeTeste());
    const valores = esquemaContato.parse({
      ...base,
      whatsapp: '(11) 98842-7310',
      email: ' contato@atlas.com.br ',
      uf: 'SP',
    });
    expect(corpoContato(valores)).toEqual({
      whatsapp: '11988427310',
      email: 'contato@atlas.com.br',
      uf: 'SP',
      pais: 'Brasil',
      horarioAtendimento: 'Segunda a sexta, das 9h às 18h',
    });
    const comRedes = esquemaContato.parse({
      ...base,
      redesSociais: { ...base.redesSociais, site: 'https://atlas.com.br' },
    });
    expect(corpoContato(comRedes).redesSociais).toEqual({ site: 'https://atlas.com.br' });
  });

  it('contato: recusa e-mail, site sem https e Instagram com @', () => {
    const base = valoresContato(landingDeTeste());
    const resultado = esquemaContato.safeParse(
      {
        ...base,
        email: 'x',
        telefone: '123',
        redesSociais: { ...base.redesSociais, instagram: '@atlas', site: 'http://atlas.com.br' },
      },
      mensagensContato,
    );
    expect(Object.keys(mensagens(resultado))).toEqual([
      'telefone',
      'email',
      'redesSociais.instagram',
      'redesSociais.site',
    ]);
    expect(mensagens(resultado)['redesSociais.site']).toMatch(/https:\/\//);
    expect(
      esquemaContato.safeParse({
        ...base,
        redesSociais: { ...base.redesSociais, site: 'https://eu:senha@atlas.com.br' },
      }).success,
    ).toBe(false);
    expect(
      esquemaContato.safeParse({
        ...base,
        redesSociais: { ...base.redesSociais, site: 'nao e url' },
      }).success,
    ).toBe(false);
  });

  it('contato: valores com redes sociais salvas', () => {
    const landing = landingDeTeste();
    landing.dados.contato = { uf: 'RJ', redesSociais: { instagram: 'atlas' } };
    expect(valoresContato(landing)).toMatchObject({
      uf: 'RJ',
      pais: '',
      redesSociais: { instagram: 'atlas', facebook: '', linkedin: '', site: '' },
    });
  });

  it('institucional: serviços com título obrigatório e no máximo 8', () => {
    const landing = landingDeTeste();
    landing.dados.institucional = {
      sobre: 'Agência',
      servicos: [{ titulo: 'Mídia' }, { titulo: 'SEO', descricao: 'Busca' }],
    };
    const valores = esquemaInstitucional.parse(valoresInstitucional(landing));
    expect(corpoInstitucional(valores)).toEqual({
      sobre: 'Agência',
      servicos: [{ titulo: 'Mídia' }, { titulo: 'SEO', descricao: 'Busca' }],
    });
    expect(corpoInstitucional({ sobre: '', servicos: [] })).toEqual({ servicos: [] });
    const semTitulo = esquemaInstitucional.safeParse(
      { sobre: '', servicos: [{ titulo: ' ', descricao: '' }] },
      mensagensInstitucional,
    );
    expect(mensagens(semTitulo)).toEqual({
      'servicos.0.titulo': 'Informe o nome do produto ou serviço, com até 80 caracteres.',
    });
    const demais = esquemaInstitucional.safeParse(
      { sobre: '', servicos: Array.from({ length: 9 }, () => ({ titulo: 'x', descricao: '' })) },
      mensagensInstitucional,
    );
    expect(mensagens(demais)).toEqual({ servicos: 'Inclua no máximo 8 produtos ou serviços.' });
    expect(CAMPOS_INSTITUCIONAL).toContain('servicos.7.descricao');
  });

  it('legal: manda só os textos preenchidos', () => {
    const valores = esquemaLegal.parse({
      ...valoresLegal(landingDeTeste()),
      termosUso: 'Termos',
    });
    expect(corpoLegal(valores)).toEqual({ termosUso: 'Termos' });
  });

  it('identidade visual: mantém logotipo e galeria atuais no PATCH', () => {
    const landing = landingDeTeste();
    landing.dados.identidadeVisual.logoImagemId = 'logo';
    landing.dados.identidadeVisual.galeriaImagemIds = ['g1'];
    const valores = esquemaIdentidadeVisual.parse({
      ...valoresIdentidadeVisual(landing),
      corPrincipal: ' #2A56C6 ',
    });
    expect(corpoIdentidadeVisual(valores, landing)).toEqual({
      modelo: 'CORPORATIVO',
      corPrincipal: '#2A56C6',
      estilo: 'CLARO',
      logoImagemId: 'logo',
      galeriaImagemIds: ['g1'],
    });
    expect(esquemaIdentidadeVisual.safeParse({ ...valores, corPrincipal: 'verde' }).success).toBe(
      false,
    );
  });

  it('nova landing: nome obrigatório e slug opcional', () => {
    expect(corpoNovaLanding(esquemaNovaLanding.parse({ nome: ' Atlas ', slug: '' }))).toEqual({
      nome: 'Atlas',
    });
    expect(corpoNovaLanding({ nome: 'Atlas', slug: 'atlas' })).toEqual({
      nome: 'Atlas',
      slug: 'atlas',
    });
    const resultado = esquemaNovaLanding.safeParse(
      { nome: '', slug: 'x'.repeat(64) },
      mensagensNovaLanding,
    );
    expect(mensagens(resultado)).toEqual({
      nome: 'Informe o nome da página, com 2 a 120 caracteres.',
      slug: 'Use até 63 caracteres no endereço.',
    });
  });

  it('filtros: status do enum e página; URL inválida vira o padrão', () => {
    const filtros = esquemaFiltrosLandings.parse({ status: 'PUBLICADA', pagina: '2' });
    expect(parametrosDaLista(filtros)).toEqual({ pagina: 2, tamanho: 20, status: 'PUBLICADA' });
    expect(parametrosDaLista(esquemaFiltrosLandings.parse({ status: 'x', pagina: '0' }))).toEqual({
      pagina: 1,
      tamanho: 20,
    });
  });
});
