import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, RefreshCw, RotateCcw, Unplug } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  getListarBmsMetaQueryKey,
  useSincronizarBmMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { invalidarRecurso } from '@/compartilhado/api/sse';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { rotuloLimite, statusBm } from '../dominio/rotulos-meta';

export const AVISO_REAUTORIZAR =
  'A Meta pediu uma nova autorização. Reautorize para voltar a ativar números nesta conta.';
export const MENSAGEM_SINCRONIZACAO =
  'Sincronização solicitada. Os dados são atualizados em instantes.';
/** Espera local depois de pedir a sincronização (RF11, ADR-007). */
export const ESPERA_SINCRONIZACAO_MS = 60_000;

export function nomeDaBm(bm: Pick<BmMeta, 'nome' | 'metaBmId'>): string {
  return bm.nome ?? `BM ${bm.metaBmId}`;
}

export interface PropsCartaoBm {
  bm: BmMeta;
  podeSincronizar: boolean;
  podeGerenciar: boolean;
  /** Reautorizar refaz o Cadastro Incorporado (RF10); indisponível sem a integração ou a 2FA. */
  reautorizacao: { aoClicar: () => void; carregando: boolean; desabilitado: boolean };
  aoDesconectar: (bm: BmMeta) => void;
}

/** Cartão de uma BM em "Contas Meta" (RF09 a RF12). */
export function CartaoBm({
  bm,
  podeSincronizar,
  podeGerenciar,
  reautorizacao,
  aoDesconectar,
}: PropsCartaoBm) {
  const queryClient = useQueryClient();
  const [aguardando, definirAguardando] = useState(false);
  const sincronizacao = useSincronizarBmMeta();
  const exigeReautorizacao = bm.status === 'EXIGE_REAUTORIZACAO';
  const selo = statusBm[bm.status];

  // Depois do 202, a ação volta em 60 s e a BM é lida de novo (ADR-007: sem consulta periódica).
  useEffect(() => {
    if (!aguardando) return;
    const prazo = setTimeout(() => {
      definirAguardando(false);
      void invalidarRecurso(queryClient, getListarBmsMetaQueryKey()[0]);
    }, ESPERA_SINCRONIZACAO_MS);
    return () => {
      clearTimeout(prazo);
    };
  }, [aguardando, queryClient]);

  function sincronizar() {
    sincronizacao.mutate(
      { id: bm.id },
      {
        onSuccess: () => {
          definirAguardando(true);
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_SINCRONIZACAO });
        },
      },
    );
  }

  const nome = nomeDaBm(bm);
  const acoes = (
    <>
      {exigeReautorizacao && podeGerenciar && (
        <Botao
          tamanho="sm"
          variante="primario"
          icone={<RotateCcw aria-hidden="true" size={14} />}
          carregando={reautorizacao.carregando}
          disabled={reautorizacao.desabilitado}
          onClick={reautorizacao.aoClicar}
        >
          Reautorizar
        </Botao>
      )}
      {podeSincronizar && (
        <Botao
          tamanho="sm"
          icone={<RefreshCw aria-hidden="true" size={14} />}
          carregando={sincronizacao.isPending}
          disabled={aguardando}
          aria-label={`Sincronizar ${nome}`}
          onClick={sincronizar}
        >
          Sincronizar
        </Botao>
      )}
      {podeGerenciar && (
        <Botao
          tamanho="sm"
          variante="perigo"
          icone={<Unplug aria-hidden="true" size={14} />}
          aria-label={`Desconectar ${nome}`}
          onClick={() => {
            aoDesconectar(bm);
          }}
        >
          Desconectar
        </Botao>
      )}
    </>
  );

  return (
    <Cartao
      titulo={
        <span className="flex flex-wrap items-center gap-2">
          {nome}
          <SeloStatus tom={selo.tom} ponto>
            {selo.rotulo}
          </SeloStatus>
        </span>
      }
      subtitulo={<span className="mono">ID {bm.metaBmId}</span>}
      acoes={<div className="flex flex-wrap items-center justify-end gap-2">{acoes}</div>}
    >
      <div className="flex flex-col gap-4">
        {exigeReautorizacao && <Aviso tom="alerta">{AVISO_REAUTORIZAR}</Aviso>}
        {bm.erroSincronizacao !== null && (
          <Aviso tom="erro" titulo="A última sincronização falhou">
            {bm.erroSincronizacao}
          </Aviso>
        )}
        <ListaChaveValor
          itens={[
            { chave: 'Status', valor: selo.rotulo },
            { chave: 'Conectada em', valor: formatarDataHora(bm.conectadaEm) },
            {
              chave: 'Última sincronização',
              valor:
                bm.ultimaSincronizacaoEm === null
                  ? 'Ainda não sincronizada'
                  : formatarDataHora(bm.ultimaSincronizacaoEm),
            },
            { chave: 'Limite de mensagens', valor: rotuloLimite(bm.limiteMensagens) },
            {
              chave: 'Máximo de números',
              valor: bm.maxNumeros === null ? '—' : <span className="num">{bm.maxNumeros}</span>,
            },
          ]}
        />
        <div>
          <Link
            to={`/integracoes/bms/${bm.id}`}
            className={classesBotao({ variante: 'fantasma', tamanho: 'sm' })}
          >
            Ver WABAs e números
            <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
      </div>
    </Cartao>
  );
}
