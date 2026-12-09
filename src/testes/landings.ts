import type {
  CatalogoVisualLanding,
  ImagemLanding,
  Landing,
  PaginaLandings,
  PrecosLanding,
  PublicacaoLanding,
} from '@/compartilhado/api/gerado/modelos';

export const ID_LANDING = '0193a4c1-1111-7000-8000-000000000001';
export const ID_IMAGEM_LOGO = '0193a4c1-2222-7000-8000-000000000001';

/** Rascunho recém-criado, com os padrões da API (país, horário e identidade visual). */
export function landingDeTeste(alteracoes: Partial<Landing> = {}): Landing {
  return {
    id: ID_LANDING,
    nome: 'Site institucional Atlas',
    slug: 'atlas-comunicacao',
    url: null,
    status: 'RASCUNHO',
    slugEditavel: true,
    venceEm: null,
    vencidaEm: null,
    renovavelAte: null,
    publicadaPrimeiraVezEm: null,
    pendencias: [],
    dados: {
      empresa: { nomeEmpresa: 'Atlas Comunicação Digital', descricao: 'Estratégia digital.' },
      contato: { pais: 'Brasil', horarioAtendimento: 'Segunda a sexta, das 9h às 18h' },
      institucional: { servicos: [] },
      legal: {},
      identidadeVisual: {
        modelo: 'CORPORATIVO',
        corPrincipal: '#0f7a52',
        estilo: 'CLARO',
        logoImagemId: null,
        galeriaImagemIds: [],
      },
    },
    imagens: [],
    criadoEm: '2026-12-08T12:00:00.000Z',
    atualizadoEm: '2026-12-08T12:00:00.000Z',
    ...alteracoes,
  };
}

/** Landing publicada por 48 h às 12:00 UTC de 08/12, no endereço local. */
export function landingPublicadaDeTeste(alteracoes: Partial<Landing> = {}): Landing {
  return landingDeTeste({
    status: 'PUBLICADA',
    slugEditavel: false,
    url: 'http://atlas-comunicacao.lp.localhost:3333',
    venceEm: '2026-12-10T12:00:00.000Z',
    publicadaPrimeiraVezEm: '2026-12-08T12:00:00.000Z',
    ...alteracoes,
  });
}

export function imagemDeTeste(alteracoes: Partial<ImagemLanding> = {}): ImagemLanding {
  return {
    id: ID_IMAGEM_LOGO,
    uso: 'LOGO',
    largura: 512,
    altura: 512,
    tamanhoBytes: 20_480,
    criadoEm: '2026-12-08T12:00:00.000Z',
    ...alteracoes,
  };
}

export function paginaLandingsDeTeste(itens: Landing[], total = itens.length): PaginaLandings {
  return { itens, total, pagina: 1, tamanho: 20 };
}

/** Preços do PRD (RF-LP-02): 24 h R$ 15,00, 48 h R$ 20,00, 72 h R$ 25,00. */
export function precosLandingDeTeste(): PrecosLanding {
  return {
    itens: [
      { prazoHoras: 24, precoCentavos: 1_500 },
      { prazoHoras: 48, precoCentavos: 2_000 },
      { prazoHoras: 72, precoCentavos: 2_500 },
    ],
  };
}

export function catalogoVisualDeTeste(): CatalogoVisualLanding {
  return {
    modelos: [
      { id: 'CORPORATIVO', nome: 'Corporativo', descricao: 'Sóbrio e direto.' },
      { id: 'MODERNO', nome: 'Moderno', descricao: 'Blocos e destaque na cor.' },
      { id: 'MINIMALISTA', nome: 'Minimalista', descricao: 'Muito espaço em branco.' },
    ],
    cores: ['#0f7a52', '#2a56c6'],
    estilos: [
      { id: 'CLARO', nome: 'Claro' },
      { id: 'SUAVE', nome: 'Suave' },
      { id: 'ESCURO', nome: 'Escuro' },
    ],
  };
}

export function publicacaoDeTeste(alteracoes: Partial<PublicacaoLanding> = {}): PublicacaoLanding {
  return {
    id: '0193a4c1-3333-7000-8000-000000000001',
    tipo: 'PUBLICACAO',
    prazoHoras: 48,
    precoCentavos: 2_000,
    venceEmAntes: null,
    venceEmDepois: '2026-12-10T12:00:00.000Z',
    cienteSemGarantiaEm: '2026-12-08T12:00:00.000Z',
    criadoPorUsuarioId: '0193a1b2-0000-7000-8000-0000000000aa',
    criadoEm: '2026-12-08T12:00:00.000Z',
    ...alteracoes,
  };
}
