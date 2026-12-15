import { Phone } from 'lucide-react';
import { useListarNumerosWabaMeta } from '@/compartilhado/api/gerado/hooks/meta/meta';
import type { NumeroWabaMeta, WabaMeta } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { AvisoSemEnvio } from '@/compartilhado/ui/aviso-sem-envio';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import {
  rotuloLimite,
  seloQualidade,
  seloSaude,
  seloStatusNome,
  seloStatusNumero,
  situacaoConta,
} from '../dominio/rotulos-meta';
import { SeloMeta } from './selo-meta';
import { DisponibilidadeWaba, nomeDaWaba } from './tabela-wabas';

const colunas: ColunaTabela<NumeroWabaMeta>[] = [
  {
    id: 'numero',
    titulo: 'Número',
    celula: (numero) => <span className="mono">{numero.numeroExibicao}</span>,
  },
  {
    id: 'nome',
    titulo: 'Nome verificado',
    celula: (numero) => (
      <span className="flex flex-col items-start gap-0.5">
        <span>{numero.nomeVerificado ?? numero.nomeSolicitado ?? '—'}</span>
        <SeloMeta selo={seloStatusNome(numero.statusNome)} />
      </span>
    ),
  },
  {
    id: 'qualidade',
    titulo: 'Qualidade',
    celula: (numero) => <SeloMeta selo={seloQualidade(numero.qualidade)} />,
  },
  {
    id: 'status',
    titulo: 'Status',
    celula: (numero) => <SeloMeta selo={seloStatusNumero(numero.status)} />,
  },
  { id: 'saude', titulo: 'Saúde', celula: (numero) => <SeloMeta selo={seloSaude(numero.saude)} /> },
  {
    id: 'limite',
    titulo: 'Limite',
    ocultarNoCelular: true,
    celula: (numero) => rotuloLimite(numero.limiteMensagens),
  },
  {
    id: 'sincronizadoEm',
    titulo: 'Sincronizado em',
    ocultarNoCelular: true,
    celula: (numero) => formatarDataHora(numero.sincronizadoEm),
  },
];

/** Uma WABA no detalhe da BM: situação, saúde, limite e a tabela dos números (RF14). */
export function TabelaNumerosWaba({ waba }: { waba: WabaMeta }) {
  const numeros = useListarNumerosWabaMeta(waba.id, {
    query: { meta: { erroTratadoNaTela: true } },
  });
  const situacao = situacaoConta[waba.situacaoConta];
  const nome = nomeDaWaba(waba);
  return (
    <Cartao
      preenchido={false}
      titulo={nome}
      subtitulo={<span className="mono">ID {waba.metaWabaId}</span>}
      acoes={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <SeloStatus tom={situacao.tom} ponto>
            {situacao.rotulo}
          </SeloStatus>
          <SeloMeta selo={seloSaude(waba.saude)} />
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-borda px-[18px] py-3 text-[13px] text-texto-2">
        <span>Limite: {rotuloLimite(waba.limiteMensagens)}</span>
        <span className="flex items-center gap-2">
          Ativação: <DisponibilidadeWaba waba={waba} />
        </span>
      </div>
      {waba.saude === 'BLOCKED' && (
        <div className="border-b border-borda p-[18px]">
          <AvisoSemEnvio waba={waba} />
        </div>
      )}
      {numeros.isError ? (
        <div className="p-[18px]">
          <AvisoErroApi erro={numeros.error} />
        </div>
      ) : (
        <TabelaDados
          rotulo={`Números da WABA ${nome}`}
          colunas={colunas}
          linhas={numeros.data?.itens}
          chaveLinha={(numero) => numero.id}
          carregando={numeros.isPending}
          vazio={
            <EstadoVazio
              icone={<Phone size={18} />}
              titulo="Nenhum número nesta WABA"
              descricao="Os números aparecem aqui depois da sincronização com a Meta."
            />
          }
        />
      )}
    </Cartao>
  );
}
