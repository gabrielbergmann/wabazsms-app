import { z } from 'zod';
import type { Landing, SecoesLandingInstitucional } from '@/compartilhado/api/gerado/modelos';
import { atualizarLandingBodyDadosOneInstitucionalServicosMax } from '@/compartilhado/api/gerado/zod/landings/landings.zod';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { secoesGeradas, textoOpcional } from './comum';

const institucional = secoesGeradas.institucional.unwrap().shape;
const servico = institucional.servicos.unwrap().element.shape;

/** Até 8 serviços (`maxItems` do contrato, RF11). */
export const MAXIMO_SERVICOS = atualizarLandingBodyDadosOneInstitucionalServicosMax;

/** Etapa Institucional (RF09, RF11): texto "sobre" e de 0 a 8 serviços com título. */
export const esquemaInstitucional = z.object({
  sobre: textoOpcional(institucional.sobre.unwrap()),
  servicos: z
    .array(
      z.object({
        titulo: z.string().trim().pipe(servico.titulo),
        descricao: textoOpcional(servico.descricao.unwrap()),
      }),
    )
    .max(MAXIMO_SERVICOS),
});
export type ValoresInstitucional = z.infer<typeof esquemaInstitucional>;

/** Campos que recebem os `erros[]` da API (`servicos.0.titulo` ... `servicos.7.descricao`). */
export const CAMPOS_INSTITUCIONAL = [
  'sobre',
  'servicos',
  ...Array.from({ length: MAXIMO_SERVICOS }, (_, indice) => [
    `servicos.${indice}.titulo` as const,
    `servicos.${indice}.descricao` as const,
  ]).flat(),
] as const;

export const mensagensInstitucional = mensagensPorCampo({
  sobre: 'Use até 3.000 caracteres no texto sobre a empresa.',
  servicos: `Inclua no máximo ${MAXIMO_SERVICOS} produtos ou serviços.`,
  'servicos.*.titulo': 'Informe o nome do produto ou serviço, com até 80 caracteres.',
  'servicos.*.descricao': 'Use até 300 caracteres na descrição do produto ou serviço.',
});

export const SERVICO_VAZIO = { titulo: '', descricao: '' } as const;

export function valoresInstitucional(landing: Landing): ValoresInstitucional {
  const dados = landing.dados.institucional;
  return {
    sobre: dados.sobre ?? '',
    servicos: dados.servicos.map((item) => ({
      titulo: item.titulo,
      descricao: item.descricao ?? '',
    })),
  };
}

export function corpoInstitucional(valores: ValoresInstitucional): SecoesLandingInstitucional {
  return {
    ...(valores.sobre !== '' && { sobre: valores.sobre }),
    servicos: valores.servicos.map((item) => ({
      titulo: item.titulo,
      ...(item.descricao !== '' && { descricao: item.descricao }),
    })),
  };
}
