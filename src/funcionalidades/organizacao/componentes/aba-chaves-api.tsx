import { Ban, KeyRound, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import {
  useListarChavesApi,
  useRevogarChaveApi,
} from '@/compartilhado/api/gerado/hooks/integracoes/integracoes';
import type { ChaveApi } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { MenuAcoes } from '@/compartilhado/ui/menu-acoes';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarData, formatarTempoRelativo } from '@/compartilhado/utilitarios/datas';
import { escopoChaveApi, recursoSumiu, situacaoChaveApi } from '../dominio/integracoes';
import { useAtualizarIntegracoes } from '../hooks/use-atualizar-integracoes';

export const AVISO_REVOGAR_CHAVE = 'Integrações que usam esta chave param de funcionar na hora.';
export const MENSAGEM_CHAVE_REVOGADA = 'Chave de API revogada.';

export interface PropsAbaChavesApi {
  podeGerenciar: boolean;
  /** Abre "Nova chave de API" a partir do estado vazio. */
  aoCriar: () => void;
}

/**
 * Aba "Chaves de API" de `/organizacao/api` (RF21, RF24): identifica a chave só pelo nome e
 * pelo prefixo; o segredo nunca volta da API depois da criação.
 */
export function AbaChavesApi({ podeGerenciar, aoCriar }: PropsAbaChavesApi) {
  const atualizar = useAtualizarIntegracoes();
  const chaves = useListarChavesApi({ query: { meta: { erroTratadoNaTela: true } } });
  const revogar = useRevogarChaveApi({ mutation: { meta: { erroTratadoNaTela: true } } });
  const [revogacao, definirRevogacao] = useState<{ aberto: boolean; chave: ChaveApi | null }>({
    aberto: false,
    chave: null,
  });

  function fecharRevogacao() {
    revogar.reset();
    definirRevogacao((atual) => ({ ...atual, aberto: false }));
  }

  function confirmarRevogacao() {
    const chave = revogacao.chave;
    if (chave === null) return;
    revogar.mutate(
      { id: chave.id },
      {
        onSuccess: () => {
          fecharRevogacao();
          exibirToast({ tom: 'sucesso', titulo: MENSAGEM_CHAVE_REVOGADA });
          void atualizar.chaves();
        },
        onError: (erro) => {
          if (!recursoSumiu(erro)) return;
          fecharRevogacao();
          exibirToast({ tom: 'erro', titulo: erro.detail, codigoRastreio: erro.rastreio });
          void atualizar.chaves();
        },
      },
    );
  }

  const colunas: ColunaTabela<ChaveApi>[] = [
    {
      id: 'nome',
      titulo: 'Nome',
      celula: (chave) => (
        <div className="flex flex-col">
          <span className="font-[550]">{chave.nome}</span>
          <span className="mono text-[12.5px] text-texto-2">{chave.prefixo}</span>
        </div>
      ),
    },
    {
      id: 'escopos',
      titulo: 'Escopos',
      celula: (chave) => (
        <ul className="m-0 flex list-none flex-col p-0 text-[13px] whitespace-normal">
          {chave.escopos.map((escopo) => (
            <li key={escopo}>{escopoChaveApi[escopo]}</li>
          ))}
        </ul>
      ),
    },
    {
      id: 'ipsPermitidos',
      titulo: 'IPs permitidos',
      ocultarNoCelular: true,
      celula: (chave) =>
        chave.ipsPermitidos.length === 0 ? (
          <span className="text-texto-2">Qualquer IP</span>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0 font-mono text-[12.5px]">
            {chave.ipsPermitidos.map((ip) => (
              <li key={ip}>{ip}</li>
            ))}
          </ul>
        ),
    },
    {
      id: 'situacao',
      titulo: 'Situação',
      celula: (chave) => (
        <SeloStatus tom={situacaoChaveApi[chave.situacao].tom} ponto>
          {situacaoChaveApi[chave.situacao].rotulo}
        </SeloStatus>
      ),
    },
    {
      id: 'criadaEm',
      titulo: 'Criada',
      ocultarNoCelular: true,
      celula: (chave) => (
        <div className="flex flex-col">
          <span>{formatarData(chave.criadaEm)}</span>
          <span className="text-[12.5px] text-texto-2">por {chave.criadaPor.nome}</span>
        </div>
      ),
    },
    {
      id: 'ultimoUsoEm',
      titulo: 'Último uso',
      ocultarNoCelular: true,
      celula: (chave) =>
        chave.ultimoUsoEm === null ? (
          <span className="text-texto-2">Nunca usada</span>
        ) : (
          <div className="flex flex-col">
            <span>{formatarTempoRelativo(chave.ultimoUsoEm)}</span>
            {chave.ultimoUsoIp !== null && (
              <span className="mono text-[12.5px] text-texto-2">{chave.ultimoUsoIp}</span>
            )}
          </div>
        ),
    },
  ];
  if (podeGerenciar) {
    colunas.push({
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (chave) =>
        chave.situacao === 'ATIVA' ? (
          <MenuAcoes
            itens={[
              {
                rotulo: 'Revogar',
                icone: <Ban aria-hidden="true" size={15} />,
                perigo: true,
                aoSelecionar: () => {
                  definirRevogacao({ aberto: true, chave });
                },
              },
            ]}
            gatilho={
              <Botao
                variante="fantasma"
                tamanho="icone"
                aria-label={`Ações da chave ${chave.nome}`}
              >
                <MoreHorizontal aria-hidden="true" size={16} />
              </Botao>
            }
          />
        ) : null,
    });
  }

  return (
    <>
      {chaves.isError ? (
        <div className="p-[18px]">
          <AvisoErroApi erro={chaves.error} />
        </div>
      ) : (
        <TabelaDados
          rotulo="Chaves de API"
          colunas={colunas}
          linhas={chaves.data?.itens}
          chaveLinha={(chave) => chave.id}
          carregando={chaves.isPending}
          vazio={
            <EstadoVazio
              icone={<KeyRound size={18} />}
              titulo="Nenhuma chave de API"
              descricao="Crie uma chave para o seu sistema comprar números e consultar pedidos e saldo pela API."
              acao={
                podeGerenciar ? (
                  <Botao variante="primario" onClick={aoCriar}>
                    Nova chave de API
                  </Botao>
                ) : undefined
              }
            />
          }
        />
      )}
      <ConfirmacaoAcao
        aberto={revogacao.aberto && revogacao.chave !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) fecharRevogacao();
        }}
        titulo="Revogar chave de API?"
        descricao={
          revogacao.chave === null ? undefined : (
            <>
              A chave <b>{revogacao.chave.nome}</b> ({revogacao.chave.prefixo}) deixa de valer de
              vez. {AVISO_REVOGAR_CHAVE}
            </>
          )
        }
        rotuloConfirmar="Revogar"
        rotuloCancelar="Voltar"
        variante="perigo"
        carregando={revogar.isPending}
        aoConfirmar={confirmarRevogacao}
      >
        {revogar.isError ? <AvisoErroApi erro={revogar.error} focar /> : undefined}
      </ConfirmacaoAcao>
    </>
  );
}
