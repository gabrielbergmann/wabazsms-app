import { useMutation } from '@tanstack/react-query';
import { exportarExtratoCsv } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import type { ExportarExtratoCsvParams } from '@/compartilhado/api/gerado/modelos';
import { exibirToast } from '@/compartilhado/ui/toast';
import { baixarArquivo } from '@/compartilhado/utilitarios/arquivo';
import { diaEmSaoPaulo } from '@/compartilhado/utilitarios/datas';

export const MENSAGEM_EXPORTACAO_GERADA = 'Exportação gerada';
/** Extrato acima do limite de linhas da API (RF26). */
export const CODIGO_EXPORTACAO_GRANDE_DEMAIS = 'CARTEIRA_EXPORTACAO_GRANDE_DEMAIS';
export const DICA_EXPORTACAO_GRANDE_DEMAIS = 'Diminua o período e tente de novo.';

/** `extrato-AAAA-MM-DD.csv` com o dia de hoje em São Paulo (RF25). */
export function nomeArquivoExtrato(agora: Date = new Date()): string {
  return `extrato-${diaEmSaoPaulo(agora)}.csv`;
}

/**
 * Exporta o extrato em CSV (RF25, ADR-005): chama a função gerada de
 * `GET /v1/carteira/lancamentos.csv` com os filtros da tela, recebe o `Blob` do cliente HTTP e
 * salva o arquivo. É uma ação do usuário, não uma leitura: fica fora do cache de consultas
 * (RNF03) e não guarda o arquivo depois de terminar (`gcTime: 0`).
 */
export function useExportarExtrato() {
  const mutacao = useMutation({
    // O OpenAPI não descreve o corpo do CSV e o gerado o tipa como `void`; o cliente HTTP
    // devolve `Blob` para respostas que não são JSON, e aqui isso é conferido.
    mutationFn: (parametros: ExportarExtratoCsvParams): Promise<Blob> =>
      exportarExtratoCsv(parametros, { headers: { Accept: 'text/csv' } }).then(
        (arquivo: unknown) => {
          if (!(arquivo instanceof Blob)) throw new Error('A exportação não devolveu um arquivo.');
          return arquivo;
        },
      ),
    gcTime: 0,
    meta: { erroTratadoNaTela: true },
    onSuccess: (arquivo) => {
      baixarArquivo(arquivo, nomeArquivoExtrato());
      exibirToast({ tom: 'sucesso', titulo: MENSAGEM_EXPORTACAO_GERADA });
    },
  });

  return {
    exportar: (parametros: ExportarExtratoCsvParams) => {
      mutacao.mutate(parametros);
    },
    exportando: mutacao.isPending,
    erro: mutacao.error,
  };
}
