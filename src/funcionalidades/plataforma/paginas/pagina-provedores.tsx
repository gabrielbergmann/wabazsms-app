import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  getListarProvedoresPlataformaQueryKey,
  useAtualizarProvedorPlataforma,
  useAtualizarSaldoProvedorPlataforma,
  useListarProvedoresPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type {
  AtualizarProvedorEntrada,
  ListaProvedoresPlataforma,
  ProvedorPlataforma,
} from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Interruptor } from '@/compartilhado/ui/interruptor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import {
  formatarMoedaEstrangeira,
  formatarPercentual,
  formatarQuantidade,
} from '@/compartilhado/utilitarios/numeros';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { CampoPrioridade } from '../componentes/campo-prioridade';
import { GavetaCredenciais } from '../componentes/gaveta-credenciais';
import { usePermissaoPlataforma } from '../hooks/use-permissao-plataforma';

/** Nova busca da lista depois de pedir a atualização do saldo (RF13). */
export const ESPERA_SALDO_MS = 5_000;

/** Origem da taxa de entrega (spec 005 da API). */
const ROTULO_ORIGEM_TAXA: Readonly<Record<string, string>> = {
  MEDIDA: 'medida',
  DECLARADA: 'declarada',
  PADRAO: 'padrão',
};

/** Saldo na moeda do provedor (centavos da moeda) e em reais, com a hora da leitura. */
function SaldoProvedor({ saldo }: { saldo: ProvedorPlataforma['saldo'] }) {
  if (saldo === null) return <span className="text-texto-2">Sem leitura</span>;
  const naMoeda = formatarMoedaEstrangeira(saldo.valorCentavos, saldo.moeda);
  return (
    <div className="flex flex-col">
      <span className="num">{naMoeda}</span>
      <span className="text-[12.5px] text-texto-2">
        {formatarDinheiro(saldo.valorBrlCentavos)} · lido em {formatarDataHora(saldo.lidoEm)}
      </span>
    </div>
  );
}

/** Situação no roteamento: ativo, inativo ou retirado até um horário, com o motivo (RF10). */
function SituacaoProvedor({ provedor }: { provedor: ProvedorPlataforma }) {
  if (provedor.foraDoRoteamentoAte !== null) {
    return (
      <div className="flex flex-col items-start gap-0.5">
        <SeloStatus tom="alerta">
          Fora do roteamento até {formatarDataHora(provedor.foraDoRoteamentoAte)}
        </SeloStatus>
        {provedor.motivoRetirada !== null && (
          <span className="text-[12.5px] text-texto-2">Motivo: {provedor.motivoRetirada}</span>
        )}
      </div>
    );
  }
  return provedor.ativo ? (
    <SeloStatus tom="sucesso" ponto>
      Ativo
    </SeloStatus>
  ) : (
    <SeloStatus tom="neutro">Inativo</SeloStatus>
  );
}

/**
 * `/plataforma/provedores` (RF10 a RF14): lista com ativo, prioridade, credenciais, retirada,
 * saldo e taxa de entrega; o Super Admin liga e desliga (desligar pede confirmação, ADR-008),
 * muda a prioridade, grava credenciais e pede a atualização do saldo.
 */
export function PaginaProvedores() {
  const queryClient = useQueryClient();
  const { configurar } = usePermissaoPlataforma();
  const lista = useListarProvedoresPlataforma({ query: { meta: { erroTratadoNaTela: true } } });
  const atualizar = useAtualizarProvedorPlataforma({
    mutation: { meta: { erroTratadoNaTela: true } },
  });
  const atualizarSaldo = useAtualizarSaldoProvedorPlataforma({
    mutation: { meta: { erroTratadoNaTela: true } },
  });
  const [erroAcao, definirErroAcao] = useState<unknown>(null);
  const [desativando, definirDesativando] = useState<ProvedorPlataforma | null>(null);
  const [comCredenciais, definirComCredenciais] = useState<ProvedorPlataforma | null>(null);
  const novaBusca = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(
    () => () => {
      clearTimeout(novaBusca.current);
    },
    [],
  );

  /** `PATCH` só com o campo alterado; a linha passa a ser a da resposta (RF11). */
  function salvar(provedor: ProvedorPlataforma, campo: AtualizarProvedorEntrada) {
    definirErroAcao(null);
    atualizar.mutate(
      { id: provedor.identificador, data: campo },
      {
        onSuccess: (atualizado) => {
          queryClient.setQueryData<ListaProvedoresPlataforma>(
            getListarProvedoresPlataformaQueryKey(),
            (atual) =>
              atual === undefined
                ? atual
                : {
                    itens: atual.itens.map((item) =>
                      item.identificador === atualizado.identificador ? atualizado : item,
                    ),
                  },
          );
          definirDesativando(null);
        },
        // A linha continua com o valor do cache: a mudança é desfeita na tela (RF14).
        onError: (erro) => {
          definirDesativando(null);
          definirErroAcao(erro);
        },
      },
    );
  }

  function pedirSaldo(provedor: ProvedorPlataforma) {
    definirErroAcao(null);
    atualizarSaldo.mutate(
      { id: provedor.identificador },
      {
        onSuccess: () => {
          exibirToast({ tom: 'sucesso', titulo: 'Atualização do saldo solicitada' });
          clearTimeout(novaBusca.current);
          novaBusca.current = setTimeout(() => {
            void queryClient.invalidateQueries({
              queryKey: getListarProvedoresPlataformaQueryKey(),
            });
          }, ESPERA_SALDO_MS);
        },
        onError: definirErroAcao,
      },
    );
  }

  /** Enquanto o `PATCH` do interruptor anda, mostra o valor pedido. */
  function ativoNaTela(provedor: ProvedorPlataforma): boolean {
    const pedido = atualizar.variables;
    if (
      atualizar.isPending &&
      pedido?.id === provedor.identificador &&
      pedido.data.ativo !== undefined
    ) {
      return pedido.data.ativo;
    }
    return provedor.ativo;
  }

  const colunas: ColunaTabela<ProvedorPlataforma>[] = [
    {
      id: 'nome',
      titulo: 'Provedor',
      celula: (p) => (
        <div className="flex flex-col">
          <span className="font-medium">{p.nome}</span>
          <span className="font-mono text-[12px] text-texto-2">{p.identificador}</span>
        </div>
      ),
    },
    { id: 'situacao', titulo: 'Situação', celula: (p) => <SituacaoProvedor provedor={p} /> },
    {
      id: 'ativo',
      titulo: 'Ativo',
      celula: (p) =>
        configurar ? (
          <Interruptor
            ocultarRotulo
            rotulo={`Ativo: ${p.nome}`}
            marcado={ativoNaTela(p)}
            desabilitado={atualizar.isPending}
            aoMudar={(marcado) => {
              if (marcado) salvar(p, { ativo: true });
              else definirDesativando(p);
            }}
          />
        ) : p.ativo ? (
          'Sim'
        ) : (
          'Não'
        ),
    },
    {
      id: 'prioridade',
      titulo: 'Prioridade',
      celula: (p) =>
        configurar ? (
          <CampoPrioridade
            nomeProvedor={p.nome}
            prioridade={p.prioridade}
            salvando={atualizar.isPending && atualizar.variables.id === p.identificador}
            aoSalvar={(prioridade) => {
              salvar(p, { prioridade });
            }}
          />
        ) : (
          <span className="num">{p.prioridade}</span>
        ),
    },
    {
      id: 'credenciais',
      titulo: 'Credencial configurada',
      celula: (p) => (p.credenciaisConfiguradas ? 'Sim' : 'Não'),
    },
    { id: 'saldo', titulo: 'Saldo', celula: (p) => <SaldoProvedor saldo={p.saldo} /> },
    {
      id: 'taxa',
      titulo: 'Taxa de entrega',
      celula: (p) => (
        <div className="flex flex-col">
          <span className="num">{formatarPercentual(p.taxaEntrega.percentual)}</span>
          <span className="text-[12.5px] text-texto-2">
            {formatarQuantidade(p.taxaEntrega.amostra)} tentativas ·{' '}
            {ROTULO_ORIGEM_TAXA[p.taxaEntrega.origem] ?? p.taxaEntrega.origem}
          </span>
        </div>
      ),
    },
    ...(configurar
      ? [
          {
            id: 'acoes',
            titulo: <span className="sr-only">Ações</span>,
            alinhamento: 'direita' as const,
            celula: (p: ProvedorPlataforma) => (
              <div className="flex justify-end gap-1.5">
                <Botao
                  tamanho="sm"
                  onClick={() => {
                    definirComCredenciais(p);
                  }}
                >
                  Credenciais
                </Botao>
                <Botao
                  tamanho="sm"
                  carregando={
                    atualizarSaldo.isPending && atualizarSaldo.variables.id === p.identificador
                  }
                  onClick={() => {
                    pedirSaldo(p);
                  }}
                >
                  Atualizar saldo
                </Botao>
              </div>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <CabecalhoPagina
        titulo="Provedores"
        descricao="Roteamento, credenciais e saldo dos provedores de números."
      />
      {erroAcao !== null && (
        <div className="mb-4">
          <AvisoErroApi erro={erroAcao} focar />
        </div>
      )}
      <Cartao preenchido={false}>
        {lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Provedores"
            colunas={colunas}
            linhas={lista.data?.itens}
            chaveLinha={(p) => p.identificador}
            carregando={lista.isPending}
          />
        )}
      </Cartao>
      <ConfirmacaoAcao
        aberto={desativando !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) definirDesativando(null);
        }}
        titulo="Desativar provedor"
        descricao={`${desativando?.nome ?? ''} sai do roteamento: pedidos novos não usam mais este provedor.`}
        rotuloConfirmar="Desativar"
        variante="perigo"
        carregando={atualizar.isPending}
        aoConfirmar={() => {
          if (desativando !== null) salvar(desativando, { ativo: false });
        }}
      />
      <GavetaCredenciais
        provedor={comCredenciais}
        aoFechar={() => {
          definirComCredenciais(null);
        }}
      />
    </>
  );
}
