import type { SecoesLanding } from '@/compartilhado/api/gerado/modelos';

/** Etapas da edição, na ordem do RF09; o id é o valor de `?etapa=` (ADR-001). */
export const ETAPAS_LANDING = [
  {
    id: 'empresa',
    rotulo: 'Empresa',
    titulo: 'Informações da empresa',
    descricao: 'Dados básicos que apresentam o seu negócio.',
  },
  {
    id: 'contato',
    rotulo: 'Contato',
    titulo: 'Informações de contato',
    descricao: 'Como os clientes e a Meta encontram a empresa.',
  },
  {
    id: 'institucional',
    rotulo: 'Institucional',
    titulo: 'Informações institucionais',
    descricao: 'Quem é a empresa e o que ela oferece.',
  },
  {
    id: 'legal',
    rotulo: 'Legal',
    titulo: 'Informações legais',
    descricao: 'Política de Privacidade e Termos de Uso da página.',
  },
  {
    id: 'identidade',
    rotulo: 'Identidade visual',
    titulo: 'Identidade visual',
    descricao: 'Modelo, cor, estilo e imagens da página.',
  },
  {
    id: 'publicacao',
    rotulo: 'Prévia e publicação',
    titulo: 'Prévia e publicação',
    descricao: 'Confira a página como ela será publicada e escolha o prazo.',
  },
] as const;

export type EtapaLanding = (typeof ETAPAS_LANDING)[number]['id'];

export const ETAPA_INICIAL: EtapaLanding = 'empresa';

const IDS_ETAPAS: readonly string[] = ETAPAS_LANDING.map((etapa) => etapa.id);

export function ehEtapaLanding(valor: string | null): valor is EtapaLanding {
  return valor !== null && IDS_ETAPAS.includes(valor);
}

export function indiceDaEtapa(etapa: EtapaLanding): number {
  return IDS_ETAPAS.indexOf(etapa);
}

/** Etapa seguinte (a última não tem). */
export function proximaEtapa(etapa: EtapaLanding): EtapaLanding | undefined {
  return ETAPAS_LANDING[indiceDaEtapa(etapa) + 1]?.id;
}

/** Etapa anterior (a primeira não tem). */
export function etapaAnterior(etapa: EtapaLanding): EtapaLanding | undefined {
  const indice = indiceDaEtapa(etapa);
  return indice === 0 ? undefined : ETAPAS_LANDING[indice - 1]?.id;
}

/** Seção dos dados da landing que cada etapa de formulário grava. */
export type SecaoLanding = keyof SecoesLanding;

const ETAPA_DA_SECAO = {
  empresa: 'empresa',
  contato: 'contato',
  institucional: 'institucional',
  legal: 'legal',
  identidadeVisual: 'identidade',
} as const satisfies Record<SecaoLanding, EtapaLanding>;

function ehSecaoLanding(valor: string): valor is SecaoLanding {
  return Object.hasOwn(ETAPA_DA_SECAO, valor);
}

const PREFIXO_DADOS = 'dados.';

/**
 * Caminho do campo sem o `dados.` que a validação do corpo do `PATCH` acrescenta: as
 * pendências e o `LANDING_INCOMPLETA` vêm como `contato.email`; o `400` do `PATCH`, como
 * `dados.contato.email`.
 */
export function caminhoNosDados(campo: string): string {
  return campo.startsWith(PREFIXO_DADOS) ? campo.slice(PREFIXO_DADOS.length) : campo;
}

/**
 * Etapa de um campo devolvido pela API, pelo primeiro segmento do caminho (`empresa.*`,
 * `contato.*`, `institucional.*`, `legal.*`, `identidadeVisual.*`); `slug` e `nome` ficam na
 * etapa de publicação. Campo desconhecido: `undefined`.
 */
export function etapaDoCampo(campo: string): EtapaLanding | undefined {
  const [primeiro = ''] = caminhoNosDados(campo).split('.');
  if (primeiro === 'slug' || primeiro === 'nome') return 'publicacao';
  return ehSecaoLanding(primeiro) ? ETAPA_DA_SECAO[primeiro] : undefined;
}

/**
 * Campo do formulário de uma seção a partir do caminho da API:
 * `dados.contato.redesSociais.site` -> `redesSociais.site` na seção `contato`.
 */
export function campoNaSecao(secao: SecaoLanding, campo: string): string {
  const caminho = caminhoNosDados(campo);
  const prefixo = `${secao}.`;
  return caminho.startsWith(prefixo) ? caminho.slice(prefixo.length) : caminho;
}
