import { ArrowRight, RotateCcw, Unplug } from 'lucide-react';
import { Link } from 'react-router';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { rotuloLimite, statusBm } from '../dominio/rotulos-meta';
import { BotaoSincronizarBm } from './botao-sincronizar-bm';

export const AVISO_REAUTORIZAR =
  'A Meta pediu uma nova autorização. Reautorize para voltar a ativar números nesta conta.';

export function nomeDaBm(bm: Pick<BmMeta, 'nome' | 'metaBmId'>): string {
  return bm.nome ?? `BM ${bm.metaBmId}`;
}

export interface PropsCartaoBm {
  bm: BmMeta;
  podeSincronizar: boolean;
  podeGerenciar: boolean;
  /** Reautorizar refaz o login da Meta (RF10); indisponível sem a integração ou a 2FA. */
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
  const exigeReautorizacao = bm.status === 'EXIGE_REAUTORIZACAO';
  const selo = statusBm[bm.status];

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
      {podeSincronizar && <BotaoSincronizarBm idBm={bm.id} nome={nome} tamanho="sm" />}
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
