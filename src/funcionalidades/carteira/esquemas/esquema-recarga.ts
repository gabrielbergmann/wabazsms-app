import { z } from 'zod';
import type { CarteiraResumoRecarga } from '@/compartilhado/api/gerado/modelos';
import { CriarRecargaBody } from '@/compartilhado/api/gerado/zod/recargas/recargas.zod';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';

/** Valores sugeridos da recarga, em centavos (RF08): R$ 50, R$ 100, R$ 200 e R$ 500. */
export const VALORES_SUGERIDOS_CENTAVOS = [5_000, 10_000, 20_000, 50_000] as const;

export const MENSAGEM_VALOR_OBRIGATORIO = 'Escolha ou informe o valor da recarga.';

/** "Informe um valor entre R$ 10,00 e R$ 2.000,00", com os limites que a API devolveu (RF08). */
export function mensagemLimiteRecarga(limites: CarteiraResumoRecarga): string {
  return `Informe um valor entre ${formatarDinheiro(limites.minimaCentavos)} e ${formatarDinheiro(limites.maximaCentavos)}`;
}

/** Sugestões que cabem nos limites da API (as que não cabem só levariam ao erro). */
export function valoresSugeridos(limites: CarteiraResumoRecarga): number[] {
  return VALORES_SUGERIDOS_CENTAVOS.filter(
    (valor) => valor >= limites.minimaCentavos && valor <= limites.maximaCentavos,
  );
}

/**
 * Valor da recarga em centavos, derivado do corpo gerado de `POST /v1/recargas`, com o
 * mínimo e o máximo de `GET /v1/carteira` (`recarga`). A API continua decidindo (RF08).
 */
export function criarEsquemaRecarga(limites: CarteiraResumoRecarga) {
  const foraDoLimite = mensagemLimiteRecarga(limites);
  return z.object({
    valorCentavos: z
      .number({ error: MENSAGEM_VALOR_OBRIGATORIO })
      .pipe(
        CriarRecargaBody.shape.valorCentavos
          .min(limites.minimaCentavos, foraDoLimite)
          .max(limites.maximaCentavos, foraDoLimite),
      ),
  });
}
export type ValoresRecarga = z.infer<ReturnType<typeof criarEsquemaRecarga>>;
