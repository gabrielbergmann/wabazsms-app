import { z } from 'zod';
import type { Landing, SecoesLandingLegal } from '@/compartilhado/api/gerado/modelos';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { secoesGeradas, semVazios, textoOpcional } from './comum';

const legal = secoesGeradas.legal.unwrap().shape;

/** Etapa Legal (RF09, RF11, RF14). */
export const esquemaLegal = z.object({
  politicaPrivacidade: textoOpcional(legal.politicaPrivacidade.unwrap()),
  termosUso: textoOpcional(legal.termosUso.unwrap()),
  informacoesAdicionais: textoOpcional(legal.informacoesAdicionais.unwrap()),
});
export type ValoresLegal = z.infer<typeof esquemaLegal>;

export const CAMPOS_LEGAL = ['politicaPrivacidade', 'termosUso', 'informacoesAdicionais'] as const;

export const mensagensLegal = mensagensPorCampo({
  politicaPrivacidade: 'Use até 20.000 caracteres na Política de Privacidade.',
  termosUso: 'Use até 20.000 caracteres nos Termos de Uso.',
  informacoesAdicionais: 'Use até 2.000 caracteres nas informações adicionais.',
});

export function valoresLegal(landing: Landing): ValoresLegal {
  const dados = landing.dados.legal;
  return {
    politicaPrivacidade: dados.politicaPrivacidade ?? '',
    termosUso: dados.termosUso ?? '',
    informacoesAdicionais: dados.informacoesAdicionais ?? '',
  };
}

export function corpoLegal(valores: ValoresLegal): SecoesLandingLegal {
  return semVazios(valores);
}
