import { queryOptions } from '@tanstack/react-query';
import {
  consultarConvite,
  getConsultarConviteUrl,
} from '@/compartilhado/api/gerado/hooks/convites/convites';

/**
 * `POST /v1/convites/consultar` é uma leitura (o token vai no corpo, nunca na URL da API):
 * o Orval gera uma mutação, então a tela a usa como consulta pela função gerada. A chave
 * segue o formato do Orval (caminho primeiro).
 */
export function opcoesConsultaConvite(token: string) {
  return queryOptions({
    queryKey: [getConsultarConviteUrl(), { token }] as const,
    queryFn: ({ signal }) => consultarConvite({ token }, { signal }),
    meta: { erroTratadoNaTela: true },
    retry: false,
    // O token é um segredo do convite: não fica no cache depois que a tela sai.
    gcTime: 0,
  });
}
