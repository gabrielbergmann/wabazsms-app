import { z } from 'zod';
import type { Landing, SecoesLandingEmpresa } from '@/compartilhado/api/gerado/modelos';
import { cnpjValido } from '@/compartilhado/utilitarios/documento';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { digitosOpcional, secoesGeradas, semVazios, textoOpcional } from './comum';

const empresa = secoesGeradas.empresa.unwrap().shape;

/** Ano de fundação: a partir do mínimo do contrato (1800) até o ano atual (spec 008 da API). */
function anoValido(texto: string): boolean {
  const ano = Number(texto);
  return empresa.anoFundacao.unwrap().safeParse(ano).success && ano <= new Date().getFullYear();
}

/** Etapa Empresa (RF09, RF11): textos do formulário validados pelos limites do contrato. */
export const esquemaEmpresa = z.object({
  nomeEmpresa: textoOpcional(empresa.nomeEmpresa.unwrap()),
  razaoSocial: textoOpcional(empresa.razaoSocial.unwrap()),
  segmento: textoOpcional(empresa.segmento.unwrap()),
  cnpj: digitosOpcional(empresa.cnpj.unwrap().refine(cnpjValido)),
  anoFundacao: z
    .string()
    .trim()
    .refine((texto) => texto === '' || anoValido(texto)),
  descricao: textoOpcional(empresa.descricao.unwrap()),
});
export type ValoresEmpresa = z.infer<typeof esquemaEmpresa>;

export const CAMPOS_EMPRESA = [
  'nomeEmpresa',
  'razaoSocial',
  'segmento',
  'cnpj',
  'anoFundacao',
  'descricao',
] as const satisfies readonly (keyof ValoresEmpresa)[];

export const mensagensEmpresa = mensagensPorCampo({
  nomeEmpresa: 'Informe o nome comercial com 2 a 120 caracteres.',
  razaoSocial: 'Use até 150 caracteres na razão social.',
  segmento: 'Use até 80 caracteres no segmento.',
  cnpj: 'Confira o CNPJ: são 14 números e os dígitos verificadores precisam bater.',
  anoFundacao: 'Informe um ano entre 1800 e o ano atual.',
  descricao: 'Use até 300 caracteres na descrição, sem caracteres especiais de controle.',
});

export function valoresEmpresa(landing: Landing): ValoresEmpresa {
  const dados = landing.dados.empresa;
  return {
    nomeEmpresa: dados.nomeEmpresa ?? '',
    razaoSocial: dados.razaoSocial ?? '',
    segmento: dados.segmento ?? '',
    cnpj: dados.cnpj ?? '',
    anoFundacao: dados.anoFundacao === undefined ? '' : String(dados.anoFundacao),
    descricao: dados.descricao ?? '',
  };
}

/** Seção `empresa` do `PATCH`: só o que foi preenchido (a API substitui a seção inteira). */
export function corpoEmpresa(valores: ValoresEmpresa): SecoesLandingEmpresa {
  const { anoFundacao, ...textos } = valores;
  return {
    ...semVazios(textos),
    ...(anoFundacao !== '' && { anoFundacao: Number(anoFundacao) }),
  };
}
