/*
 * Contrato provisório (spec 002 do app, ADR-010 e ADR-015).
 *
 * Único arquivo com tipos e chamadas da API escritos à mão. Guarda só o que o OpenAPI da API
 * ainda não publica: o saldo da carteira em `GET /v1/carteira` (spec 004 da API, em
 * implementação). Organizações, equipe, convites, notificações e o SSE da spec 003 já vêm do
 * cliente gerado. Quando a API publicar a carteira: `pnpm api:gerar`, trocar o uso no
 * cabeçalho (`ChipSaldo`) e no tempo real pelo hook gerado e apagar este arquivo. A chave
 * segue o formato do Orval (caminho da rota primeiro), para a invalidação por prefixo
 * (`invalidarRecurso`) continuar valendo.
 */
import { queryOptions } from '@tanstack/react-query';
import { clienteHttp } from './cliente-http';

export const CAMINHO_CARTEIRA = '/v1/carteira';

export interface SaldoCarteira {
  saldoDisponivelCentavos: number;
  saldoReservadoCentavos: number;
}

export function opcoesConsultaSaldo() {
  return queryOptions({
    queryKey: [CAMINHO_CARTEIRA] as const,
    queryFn: ({ signal }) =>
      clienteHttp<SaldoCarteira>(CAMINHO_CARTEIRA, { method: 'GET', signal }),
  });
}
