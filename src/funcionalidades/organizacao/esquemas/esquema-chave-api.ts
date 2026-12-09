import { z } from 'zod';
import type { CriarChaveApiEntrada } from '@/compartilhado/api/gerado/modelos';
import {
  CriarChaveApiBody,
  criarChaveApiBodyIpsPermitidosItemMax,
  criarChaveApiBodyIpsPermitidosMax,
} from '@/compartilhado/api/gerado/zod/integracoes/integracoes.zod';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';

export const MENSAGEM_IPS_INVALIDOS = `Informe até ${String(criarChaveApiBodyIpsPermitidosMax)} IPs ou faixas CIDR, um por linha, com até ${String(criarChaveApiBodyIpsPermitidosItemMax)} caracteres cada.`;

/** Linhas não vazias do campo de IPs (um IP ou faixa CIDR por linha). */
export function linhasDeIps(texto: string): string[] {
  return texto
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha !== '');
}

/**
 * "Nova chave de API" (RF22): nome e escopos do corpo gerado de `POST
 * /v1/integracoes/chaves-api`; os IPs ficam num texto com um por linha. O formato de IP ou
 * CIDR é conferido pela API (`API_IPS_INVALIDOS`, RF25).
 */
export const esquemaChaveApi = z.object({
  nome: CriarChaveApiBody.shape.nome,
  escopos: CriarChaveApiBody.shape.escopos,
  ips: z.string().refine((texto) => {
    const linhas = linhasDeIps(texto);
    return (
      linhas.length <= criarChaveApiBodyIpsPermitidosMax &&
      linhas.every((linha) => linha.length <= criarChaveApiBodyIpsPermitidosItemMax)
    );
  }, MENSAGEM_IPS_INVALIDOS),
});
export type ValoresChaveApi = z.infer<typeof esquemaChaveApi>;

export const VALORES_INICIAIS_CHAVE_API: ValoresChaveApi = { nome: '', escopos: [], ips: '' };

export const mensagensChaveApi = mensagensPorCampo({
  nome: 'Informe um nome com 2 a 80 caracteres, como "Integração WABAZ".',
  escopos: 'Escolha ao menos um escopo.',
});

/** Corpo do `POST`: sem `ipsPermitidos` quando o campo fica vazio (aceita qualquer IP). */
export function corpoChaveApi(valores: ValoresChaveApi): CriarChaveApiEntrada {
  const ips = linhasDeIps(valores.ips);
  return {
    nome: valores.nome,
    escopos: valores.escopos,
    ...(ips.length > 0 && { ipsPermitidos: ips }),
  };
}
