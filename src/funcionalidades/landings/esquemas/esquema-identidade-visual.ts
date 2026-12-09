import { z } from 'zod';
import type { Landing, SecoesLandingIdentidadeVisual } from '@/compartilhado/api/gerado/modelos';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { secoesGeradas } from './comum';

const identidade = secoesGeradas.identidadeVisual.unwrap().shape;

/** Etapa Identidade visual (RF13): modelo, cor `#RRGGBB` e estilo; imagens têm envio próprio. */
export const esquemaIdentidadeVisual = z.object({
  modelo: identidade.modelo,
  corPrincipal: z.string().trim().pipe(identidade.corPrincipal),
  estilo: identidade.estilo,
});
export type ValoresIdentidadeVisual = z.infer<typeof esquemaIdentidadeVisual>;

export const CAMPOS_IDENTIDADE_VISUAL = ['modelo', 'corPrincipal', 'estilo'] as const;

export const mensagensIdentidadeVisual = mensagensPorCampo({
  modelo: 'Escolha um dos modelos.',
  corPrincipal: 'Informe a cor no formato #RRGGBB, como #0f7a52.',
  estilo: 'Escolha um dos estilos.',
});

export function valoresIdentidadeVisual(landing: Landing): ValoresIdentidadeVisual {
  const { modelo, corPrincipal, estilo } = landing.dados.identidadeVisual;
  return { modelo, corPrincipal, estilo };
}

/**
 * Seção `identidadeVisual` do `PATCH`: a API substitui a seção inteira, então o logotipo e a
 * galeria atuais (ligados pela API a cada envio de imagem) seguem junto.
 */
export function corpoIdentidadeVisual(
  valores: ValoresIdentidadeVisual,
  landing: Landing,
): SecoesLandingIdentidadeVisual {
  const { logoImagemId, galeriaImagemIds } = landing.dados.identidadeVisual;
  return { ...valores, logoImagemId, galeriaImagemIds };
}
