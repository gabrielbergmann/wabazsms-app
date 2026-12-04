import { z } from 'zod';
import { esquemaCodigoAplicativo } from '@/compartilhado/dominio/dois-fatores';

/** Só o código do aplicativo: ativação e novos códigos de recuperação (RF30, RF33). */
export const esquemaFormularioCodigoAplicativo = z.object({ codigo: esquemaCodigoAplicativo });
export type ValoresCodigoAplicativo = z.infer<typeof esquemaFormularioCodigoAplicativo>;
