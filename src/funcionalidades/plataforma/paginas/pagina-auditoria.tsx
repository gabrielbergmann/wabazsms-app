import { useState } from 'react';
import { useListarAuditoriaPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { RegistroAuditoriaPlataforma } from '@/compartilhado/api/gerado/modelos';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Gaveta } from '@/compartilhado/ui/gaveta';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { erroDoPeriodo, formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { BlocoJson } from '../componentes/bloco-json';
import { CampoBuscaAdiada } from '../componentes/campo-busca-adiada';
import { FiltroPeriodo } from '../componentes/filtro-periodo';
import {
  esquemaFiltrosAuditoria,
  parametrosAuditoria,
  TAMANHO_PAGINA_PLATAFORMA,
} from '../esquemas/filtros';

function Id({ valor }: { valor: string | null }) {
  if (valor === null) return <span className="text-texto-2">—</span>;
  return <span className="font-mono text-[12.5px] break-all">{valor}</span>;
}

const COLUNAS: ColunaTabela<RegistroAuditoriaPlataforma>[] = [
  { id: 'ocorridoEm', titulo: 'Data', celula: (r) => formatarDataHora(r.ocorridoEm) },
  {
    id: 'acao',
    titulo: 'Ação',
    celula: (r) => <span className="font-mono text-[12.5px]">{r.acao}</span>,
  },
  {
    id: 'ator',
    titulo: 'Ator',
    celula: (r) => (
      <div className="flex flex-col">
        <span>{r.atorTipo}</span>
        <Id valor={r.atorId} />
      </div>
    ),
  },
  {
    id: 'recurso',
    titulo: 'Recurso',
    ocultarNoCelular: true,
    celula: (r) => (
      <div className="flex flex-col">
        <span>{r.recursoTipo}</span>
        <Id valor={r.recursoId} />
      </div>
    ),
  },
];

/** Todos os campos devolvidos do registro, na `Gaveta` (RF33). */
function GavetaRegistro({
  registro,
  aoFechar,
}: {
  registro: RegistroAuditoriaPlataforma | null;
  aoFechar: () => void;
}) {
  return (
    <Gaveta
      aberto={registro !== null}
      aoMudarAberto={(aberto) => {
        if (!aberto) aoFechar();
      }}
      titulo="Registro de auditoria"
      descricao={registro?.acao}
    >
      {registro !== null && (
        <div className="flex flex-col gap-5">
          <ListaChaveValor
            itens={[
              { chave: 'Id', valor: <Id valor={registro.id} /> },
              { chave: 'Data', valor: formatarDataHora(registro.ocorridoEm) },
              { chave: 'Ação', valor: registro.acao },
              { chave: 'Tipo do ator', valor: registro.atorTipo },
              { chave: 'Ator', valor: <Id valor={registro.atorId} /> },
              { chave: 'Organização', valor: <Id valor={registro.organizacaoId} /> },
              { chave: 'Tipo do recurso', valor: registro.recursoTipo },
              { chave: 'Recurso', valor: <Id valor={registro.recursoId} /> },
              { chave: 'IP', valor: <Id valor={registro.ip} /> },
              { chave: 'Rastreio', valor: <Id valor={registro.rastreio} /> },
            ]}
          />
          <BlocoJson titulo="Dados" valor={registro.dados} />
        </div>
      )}
    </Gaveta>
  );
}

/**
 * `/plataforma/auditoria` (RF33): ação, organização, ator, tipo e id do recurso e período na
 * URL; cada registro abre numa `Gaveta`. Ajustes e estornos: ações `carteira.ajuste_manual`
 * e `carteira.estorno_manual` (ADR-002).
 */
export function PaginaAuditoria() {
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosAuditoria);
  const [aberto, definirAberto] = useState<RegistroAuditoriaPlataforma | null>(null);
  const erroPeriodo = erroDoPeriodo(filtros.de, filtros.ate);
  const lista = useListarAuditoriaPlataforma(parametrosAuditoria(filtros), {
    query: { enabled: erroPeriodo === undefined, meta: { erroTratadoNaTela: true } },
  });

  return (
    <>
      <CabecalhoPagina
        titulo="Auditoria"
        descricao="Quem fez o quê na plataforma, do mais recente para o mais antigo."
      />
      <Cartao preenchido={false}>
        <BarraFiltros>
          <CampoBuscaAdiada
            rotulo="Ação"
            valor={filtros.acao}
            placeholder="carteira.ajuste_manual"
            aoMudar={(valor) => {
              definirFiltros({ acao: valor });
            }}
          />
          <CampoBuscaAdiada
            rotulo="Organização (id)"
            valor={filtros.organizacaoId}
            aoMudar={(valor) => {
              definirFiltros({ organizacaoId: valor });
            }}
          />
          <CampoBuscaAdiada
            rotulo="Ator (id)"
            valor={filtros.atorId}
            aoMudar={(valor) => {
              definirFiltros({ atorId: valor });
            }}
          />
          <CampoBuscaAdiada
            rotulo="Tipo do recurso"
            valor={filtros.recursoTipo}
            aoMudar={(valor) => {
              definirFiltros({ recursoTipo: valor });
            }}
          />
          <CampoBuscaAdiada
            rotulo="Recurso (id)"
            valor={filtros.recursoId}
            aoMudar={(valor) => {
              definirFiltros({ recursoId: valor });
            }}
          />
          <FiltroPeriodo
            de={filtros.de}
            ate={filtros.ate}
            erro={erroPeriodo}
            aoMudar={definirFiltros}
          />
        </BarraFiltros>
        {erroPeriodo !== undefined ? (
          <EstadoVazio
            titulo="Período inválido"
            descricao="Corrija as datas do filtro para ver os registros."
          />
        ) : lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Registros de auditoria"
            colunas={COLUNAS}
            linhas={lista.data?.itens}
            chaveLinha={(r) => r.id}
            carregando={lista.isPending}
            aoClicarLinha={definirAberto}
            vazio={<EstadoVazio titulo="Nenhum registro encontrado" descricao="Mude os filtros." />}
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_PLATAFORMA,
              total: lista.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
          />
        )}
      </Cartao>
      <GavetaRegistro
        registro={aberto}
        aoFechar={() => {
          definirAberto(null);
        }}
      />
    </>
  );
}
