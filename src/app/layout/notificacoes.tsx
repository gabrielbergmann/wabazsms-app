import { useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  getListarNotificacoesQueryKey,
  useListarNotificacoes,
  useMarcarNotificacaoLida,
  useMarcarTodasNotificacoesLidas,
} from '@/compartilhado/api/gerado/hooks/notificacoes/notificacoes';
import type { Notificacao } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { Carregando } from '@/compartilhado/ui/carregando';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { PainelFlutuante } from '@/compartilhado/ui/painel-flutuante';
import { caminhoInterno } from '@/compartilhado/utilitarios/caminho-seguro';
import { formatarTempoRelativo } from '@/compartilhado/utilitarios/datas';

export const TAMANHO_PAINEL_NOTIFICACOES = 8;
const MAXIMO_CONTADOR = 9;

/** Contador do sino (RF28 da spec 003): até "9+". */
export function textoContador(naoLidas: number): string {
  return naoLidas > MAXIMO_CONTADOR ? `${String(MAXIMO_CONTADOR)}+` : String(naoLidas);
}

/** Sino do cabeçalho com as notificações mais recentes (RF16). */
export function Notificacoes() {
  const queryClient = useQueryClient();
  const consulta = useListarNotificacoes(
    { pagina: 1, tamanho: TAMANHO_PAINEL_NOTIFICACOES },
    { query: { meta: { erroTratadoNaTela: true } } },
  );
  const navegar = useNavigate();
  const [aberto, definirAberto] = useState(false);
  // Sem parâmetros, a chave gerada é o prefixo de todas as páginas de notificações.
  const atualizar = () =>
    queryClient.invalidateQueries({ queryKey: getListarNotificacoesQueryKey() });
  const marcarTodas = useMarcarTodasNotificacoesLidas({ mutation: { onSuccess: atualizar } });
  const marcarUma = useMarcarNotificacaoLida({ mutation: { onSuccess: atualizar } });
  const itens = consulta.data?.itens ?? [];
  const naoLidas = consulta.data?.totalNaoLidas ?? 0;

  function abrir(item: Notificacao) {
    if (!item.lida) marcarUma.mutate({ id: item.id });
    // Só segue caminho interno; link externo ou malformado só marca como lida (RF30 da 003).
    const destino = caminhoInterno(item.link);
    if (destino !== null) {
      definirAberto(false);
      void navegar(destino);
    }
  }

  return (
    <PainelFlutuante
      titulo="Notificações"
      aberto={aberto}
      aoMudarAberto={definirAberto}
      rodape={
        <Link
          to="/notificacoes"
          className="font-medium text-texto-2 hover:text-texto"
          onClick={() => {
            definirAberto(false);
          }}
        >
          Ver todas
        </Link>
      }
      acoes={
        <Botao
          tamanho="sm"
          variante="fantasma"
          disabled={naoLidas === 0}
          carregando={marcarTodas.isPending}
          onClick={() => {
            marcarTodas.mutate();
          }}
        >
          Marcar todas como lidas
        </Botao>
      }
      gatilho={
        <Botao
          variante="fantasma"
          tamanho="icone"
          className="relative"
          aria-label={naoLidas > 0 ? `Notificações, ${String(naoLidas)} não lidas` : 'Notificações'}
        >
          <Bell aria-hidden="true" size={16} />
          {naoLidas > 0 && (
            <span
              aria-hidden="true"
              className="num absolute -top-0.5 -right-0.5 grid h-4 min-w-4 place-items-center rounded-full border-2 border-fundo bg-destaque px-[3px] text-[10px] leading-none font-semibold text-texto-inverso"
            >
              {textoContador(naoLidas)}
            </span>
          )}
        </Botao>
      }
    >
      {consulta.isPending ? (
        <div className="p-4">
          <Carregando mostrarRotulo rotulo="Carregando notificações…" />
        </div>
      ) : consulta.isError ? (
        <div className="p-3">
          <Aviso tom="erro" codigoRastreio={consulta.error.rastreio}>
            {consulta.error.detail}
          </Aviso>
        </div>
      ) : itens.length === 0 ? (
        <EstadoVazio
          titulo="Nenhuma notificação"
          descricao="Avisos de pedidos e da carteira aparecem aqui."
        />
      ) : (
        <ul className="m-0 list-none py-1.5 pl-0">
          {itens.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="flex w-full items-start gap-3 border-0 bg-transparent px-4 py-[9px] text-left hover:bg-linha-hover"
                onClick={() => {
                  abrir(item);
                }}
              >
                <span
                  aria-hidden="true"
                  className="grid size-[26px] shrink-0 place-items-center rounded-logo border border-borda bg-superficie-2 text-texto-2"
                >
                  <Bell size={14} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] leading-[1.4] font-medium">{item.titulo}</p>
                  <p className="text-[13px] leading-[1.4] text-texto-2">{item.mensagem}</p>
                  <p className="mt-px text-xs text-texto-3">
                    <time dateTime={item.criadoEm}>{formatarTempoRelativo(item.criadoEm)}</time>
                  </p>
                </div>
                {!item.lida && (
                  <>
                    <span
                      aria-hidden="true"
                      className="mt-2 size-[7px] shrink-0 rounded-full bg-destaque"
                    />
                    <span className="sr-only">(não lida)</span>
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </PainelFlutuante>
  );
}
