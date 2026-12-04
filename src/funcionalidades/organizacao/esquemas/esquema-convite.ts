import type { z } from 'zod';
import { CriarConviteBody } from '@/compartilhado/api/gerado/zod/convites/convites.zod';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';

/** "Convidar usuário" (RF17): o corpo gerado de `POST /v1/convites`, sem nada a mais. */
export const esquemaConvite = CriarConviteBody;
export type ValoresConvite = z.infer<typeof esquemaConvite>;

export const mensagensConvite = mensagensPorCampo({
  email: 'Informe um e-mail válido, como maria@empresa.com.br.',
  perfil: 'Escolha o perfil de acesso.',
});
