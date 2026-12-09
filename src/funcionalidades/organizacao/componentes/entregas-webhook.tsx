import { Inbox, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useListarEntregasWebhook } from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import type { EntregaWebhookResumo } from '@/compartilhado/api/gerado/modelos';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { Botao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { eventoWebhook, statusEntrega } from '../dominio/integracoes';
import {
  esquemaFiltrosEntregas,
  parametrosEntregas,
  TAMANHO_PAGINA_ENTREGAS,
  temFiltroEntregas,
  type FiltrosEntregas,
} from '../esquemas/filtros-integracoes';
import { GavetaEntrega } from './gaveta-entrega';

const OPCOES_STATUS = Object.entries(statusEntrega).map(([valor, { rotulo }]) => ({
  valor,
  rotulo,
}));
const OPCOES_EVENTO = Object.entries(eventoWebhook).map(([valor, rotulo]) => ({ valor, rotulo }));

const colunas: ColunaTabela<EntregaWebhookResumo>[] = [
  { id: 'tipoEvento', titulo: 'Evento', celula: (entrega) => eventoWebhook[entrega.tipoEvento] },
  {
    id: 'status',
    titulo: 'Status',
    celula: (entrega) => {
      const status = statusEntrega[entrega.status];
      return (
        <SeloStatus tom={status.tom} ponto pulsar={entrega.status === 'PENDENTE'}>
          {status.rotulo}
        </SeloStatus>
      );
    },
  },
  { id: 'tentativas', titulo: 'Tentativas', alinhamento: 'direita', celula: (e) => e.tentativas },
  {
    id: 'ultimoStatusHttp',
    titulo: 'Último HTTP',
    alinhamento: 'direita',
    ocultarNoCelular: true,
    celula: (entrega) => entrega.ultimoStatusHttp ?? '—',
  },
  {
    id: 'criadoEm',
    titulo: 'Criada em',
    ocultarNoCelular: true,
    celula: (entrega) => formatarDataHora(entrega.criadoEm),
  },
  {
    id: 'entregueEm',
    titulo: 'Entregue em',
    ocultarNoCelular: true,
    celula: (entrega) => (entrega.entregueEm === null ? '—' : formatarDataHora(entrega.entregueEm)),
  },
];

/**
 * Entregas do webhook (RF36): filtros e página na URL, "Atualizar" sob demanda e nenhuma
 * consulta periódica (ADR-006). Clicar numa entrega abre a gaveta (RF37).
 */
export function EntregasWebhook({ idWebhook }: { idWebhook: string }) {
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosEntregas);
  const entregas = useListarEntregasWebhook(idWebhook, parametrosEntregas(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });
  const [gaveta, definirGaveta] = useState<{ aberto: boolean; entregaId: string | null }>({
    aberto: false,
    entregaId: null,
  });

  return (
    <Cartao titulo="Entregas" preenchido={false}>
      <BarraFiltros
        acoes={
          <Botao
            tamanho="sm"
            icone={<RefreshCw aria-hidden="true" size={14} />}
            carregando={entregas.isFetching}
            onClick={() => {
              void entregas.refetch();
            }}
          >
            Atualizar
          </Botao>
        }
      >
        <SeletorDropdown
          rotulo="Status"
          opcoes={OPCOES_STATUS}
          valor={filtros.status}
          aoMudar={(valor) => {
            definirFiltros({ status: valor as FiltrosEntregas['status'] });
          }}
        />
        <SeletorDropdown
          rotulo="Evento"
          opcoes={OPCOES_EVENTO}
          valor={filtros.tipoEvento}
          aoMudar={(valor) => {
            definirFiltros({ tipoEvento: valor as FiltrosEntregas['tipoEvento'] });
          }}
        />
      </BarraFiltros>
      {entregas.isError ? (
        <div className="p-[18px]">
          <AvisoErroApi erro={entregas.error} />
        </div>
      ) : (
        <TabelaDados
          rotulo="Entregas do webhook"
          colunas={colunas}
          linhas={entregas.data?.itens}
          chaveLinha={(entrega) => entrega.id}
          carregando={entregas.isPending}
          aoClicarLinha={(entrega) => {
            definirGaveta({ aberto: true, entregaId: entrega.id });
          }}
          paginacao={{
            pagina: filtros.pagina,
            tamanho: TAMANHO_PAGINA_ENTREGAS,
            total: entregas.data?.total ?? 0,
            aoMudar: (pagina) => {
              definirFiltros({ pagina });
            },
          }}
          vazio={
            temFiltroEntregas(filtros) ? (
              <EstadoVazio
                icone={<Inbox size={18} />}
                titulo="Nenhuma entrega com esses filtros"
                acao={
                  <Botao
                    onClick={() => {
                      definirFiltros({ status: '', tipoEvento: '' });
                    }}
                  >
                    Limpar filtros
                  </Botao>
                }
              />
            ) : (
              <EstadoVazio
                icone={<Inbox size={18} />}
                titulo="Nenhuma entrega ainda"
                descricao="Os eventos assinados aparecem aqui. Use “Enviar teste” para conferir a integração."
              />
            )
          }
        />
      )}
      <GavetaEntrega
        idWebhook={idWebhook}
        entregaId={gaveta.entregaId}
        aberto={gaveta.aberto}
        aoFechar={() => {
          definirGaveta((atual) => ({ ...atual, aberto: false }));
        }}
      />
    </Cartao>
  );
}
