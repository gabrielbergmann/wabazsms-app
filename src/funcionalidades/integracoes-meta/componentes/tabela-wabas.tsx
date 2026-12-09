import type { ReactNode } from 'react';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { rotuloLimite, seloSaude, situacaoConta, statusBm } from '../dominio/rotulos-meta';
import type { LinhaWaba } from '../hooks/use-wabas-das-bms';
import { nomeDaBm } from './cartao-bm';
import { SeloMeta } from './selo-meta';

export function nomeDaWaba(waba: { nome: string | null; metaWabaId: string }): string {
  return waba.nome ?? `WABA ${waba.metaWabaId}`;
}

/** Disponível para ativação ou o motivo de não estar (RF13). */
export function DisponibilidadeWaba({
  waba,
}: {
  waba: { disponivelParaAtivacao: boolean; motivoIndisponivel: string | null };
}) {
  if (waba.disponivelParaAtivacao) {
    return (
      <SeloStatus tom="sucesso" ponto>
        Disponível
      </SeloStatus>
    );
  }
  return (
    <span className="flex flex-col items-start gap-0.5">
      <SeloStatus tom="neutro" ponto>
        Indisponível
      </SeloStatus>
      {waba.motivoIndisponivel !== null && (
        <span className="text-[12.5px] text-texto-2">{waba.motivoIndisponivel}</span>
      )}
    </span>
  );
}

const colunas: ColunaTabela<LinhaWaba>[] = [
  {
    id: 'waba',
    titulo: 'WABA',
    celula: ({ waba }) => (
      <span className="flex flex-col">
        <span className="font-[550]">{nomeDaWaba(waba)}</span>
        <span className="mono text-[12.5px] text-texto-2">{waba.metaWabaId}</span>
      </span>
    ),
  },
  { id: 'bm', titulo: 'BM', celula: ({ bm }) => nomeDaBm(bm) },
  { id: 'limite', titulo: 'Limite', celula: ({ waba }) => rotuloLimite(waba.limiteMensagens) },
  { id: 'saude', titulo: 'Saúde', celula: ({ waba }) => <SeloMeta selo={seloSaude(waba.saude)} /> },
  {
    id: 'situacao',
    titulo: 'Situação da conta',
    celula: ({ waba }) => {
      const selo = situacaoConta[waba.situacaoConta];
      return (
        <SeloStatus tom={selo.tom} ponto>
          {selo.rotulo}
        </SeloStatus>
      );
    },
  },
  {
    id: 'numeros',
    titulo: 'Números',
    alinhamento: 'direita',
    celula: ({ numeros }) => <span className="num">{numeros ?? '—'}</span>,
  },
  {
    id: 'ativacao',
    titulo: 'Ativação',
    ocultarNoCelular: true,
    celula: ({ waba }) => <DisponibilidadeWaba waba={waba} />,
  },
  {
    id: 'statusBm',
    titulo: 'Status da BM',
    ocultarNoCelular: true,
    celula: ({ bm }) => {
      const selo = statusBm[bm.status];
      return (
        <SeloStatus tom={selo.tom} ponto>
          {selo.rotulo}
        </SeloStatus>
      );
    },
  },
];

export interface PropsTabelaWabas {
  linhas: readonly LinhaWaba[] | undefined;
  carregando: boolean;
  vazio: ReactNode;
  aoClicarLinha: (linha: LinhaWaba) => void;
}

/** Uma linha por WABA, com a BM, limite, saúde, situação, números e disponibilidade (RF13). */
export function TabelaWabas({ linhas, carregando, vazio, aoClicarLinha }: PropsTabelaWabas) {
  return (
    <TabelaDados
      rotulo="WABAs das contas Meta"
      colunas={colunas}
      linhas={linhas}
      chaveLinha={({ waba }) => waba.id}
      carregando={carregando}
      vazio={vazio}
      aoClicarLinha={aoClicarLinha}
    />
  );
}
