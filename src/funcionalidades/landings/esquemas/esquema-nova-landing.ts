import { z } from 'zod';
import type { CriarLandingEntrada } from '@/compartilhado/api/gerado/modelos';
import { CriarLandingBody } from '@/compartilhado/api/gerado/zod/landings/landings.zod';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { textoOpcional } from './comum';

/** Slug (opcional na criação, editável na publicação): o padrão completo é da API (RF06). */
export const esquemaSlug = textoOpcional(CriarLandingBody.shape.slug.unwrap());

export const MENSAGEM_SLUG = 'Use até 63 caracteres no endereço.';

/** "Nova landing page" (RF06 a RF08): nome obrigatório e slug opcional. */
export const esquemaNovaLanding = z.object({
  nome: z.string().trim().pipe(CriarLandingBody.shape.nome),
  slug: esquemaSlug,
});
export type ValoresNovaLanding = z.infer<typeof esquemaNovaLanding>;

export const CAMPOS_NOVA_LANDING = ['nome', 'slug'] as const;

export const VALORES_INICIAIS_NOVA_LANDING: ValoresNovaLanding = { nome: '', slug: '' };

export const mensagensNovaLanding = mensagensPorCampo({
  nome: 'Informe o nome da página, com 2 a 120 caracteres.',
  slug: MENSAGEM_SLUG,
});

/** Corpo do `POST /v1/landings`: sem slug, a API gera um a partir do nome. */
export function corpoNovaLanding(valores: ValoresNovaLanding): CriarLandingEntrada {
  return { nome: valores.nome, ...(valores.slug !== '' && { slug: valores.slug }) };
}

/** Slug editado na etapa de publicação (RF12): aqui ele é obrigatório. */
export const esquemaEdicaoSlug = z.object({
  slug: z.string().trim().min(1).pipe(CriarLandingBody.shape.slug.unwrap()),
});
export type ValoresEdicaoSlug = z.infer<typeof esquemaEdicaoSlug>;

export const mensagensEdicaoSlug = mensagensPorCampo({
  slug: 'Informe o endereço, com até 63 caracteres.',
});
