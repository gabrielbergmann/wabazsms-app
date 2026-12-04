import { z } from 'zod';
import { EditarOrganizacaoBody } from '@/compartilhado/api/gerado/zod/organizacao/organizacao.zod';
import {
  documentoValido,
  MENSAGEM_DOCUMENTO_INVALIDO,
} from '@/compartilhado/utilitarios/documento';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { telefoneValido } from '../dominio/telefone';

export const MENSAGEM_TELEFONE_INVALIDO =
  'Informe o telefone com DDD, como (11) 98888-7777, ou deixe em branco.';

/**
 * Formulário de `/organizacao/configuracoes` (RF06 a RF09): parte do corpo gerado de
 * `PATCH /v1/organizacao`; documento e telefone ficam com máscara na tela e são
 * convertidos no envio.
 */
export const esquemaOrganizacao = z.object({
  nome: EditarOrganizacaoBody.shape.nome.unwrap(),
  documento: z.string().refine(documentoValido, MENSAGEM_DOCUMENTO_INVALIDO),
  emailContato: EditarOrganizacaoBody.shape.emailContato.unwrap(),
  telefone: z.string().refine(telefoneValido, MENSAGEM_TELEFONE_INVALIDO),
});
export type ValoresOrganizacao = z.infer<typeof esquemaOrganizacao>;

export const CAMPOS_ORGANIZACAO = ['nome', 'documento', 'emailContato', 'telefone'] as const;

export const mensagensOrganizacao = mensagensPorCampo({
  nome: 'Informe o nome da organização, com 2 a 120 caracteres.',
  emailContato: 'Informe um e-mail válido, como contato@empresa.com.br.',
});
