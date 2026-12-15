import { useQueryClient } from '@tanstack/react-query';
import { MonitorSmartphone } from 'lucide-react';
import { useState } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getListarSessoesQueryKey,
  useEncerrarOutrasSessoes,
  useEncerrarSessao,
  useListarSessoes,
} from '@/compartilhado/api/gerado/hooks/sessoes/sessoes';
import type { SessaoResumo } from '@/compartilhado/api/gerado/modelos';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { descreverAgente } from '../dominio/descrever-agente';

export const MENSAGEM_SESSAO_JA_ENCERRADA = 'Essa sessão já tinha sido encerrada.';

/** Mais recente primeiro, pelo último uso (RF35). */
export function ordenarSessoes(sessoes: readonly SessaoResumo[]): SessaoResumo[] {
  return [...sessoes].sort((a, b) => b.ultimoUsoEm.localeCompare(a.ultimoUsoEm));
}

/** Navegador e sistema; a sessão da extensão vem identificada (RF09 da spec 010). */
export function descreverSessao(sessao: SessaoResumo): string {
  const dispositivo = descreverAgente(sessao.agenteUsuario);
  return sessao.tipo === 'EXTENSAO' ? `Extensão do navegador, ${dispositivo}` : dispositivo;
}

function descreverEncerramento(sessao: SessaoResumo): string {
  return sessao.tipo === 'EXTENSAO'
    ? 'A extensão vai parar de receber códigos neste navegador.'
    : `${descreverAgente(sessao.agenteUsuario)}, IP ${sessao.ip}, vai precisar entrar de novo.`;
}

/** Aba "Sessões" (RF35, RF36). */
export function PaginaSessoes() {
  const queryClient = useQueryClient();
  const sessoes = useListarSessoes();
  const [paraEncerrar, definirParaEncerrar] = useState<SessaoResumo | null>(null);
  const [encerrandoOutras, definirEncerrandoOutras] = useState(false);
  const atualizarLista = () =>
    queryClient.invalidateQueries({ queryKey: getListarSessoesQueryKey() });
  const encerrar = useEncerrarSessao({ mutation: { meta: { erroTratadoNaTela: true } } });
  const encerrarOutras = useEncerrarOutrasSessoes();
  const linhas = sessoes.data === undefined ? undefined : ordenarSessoes(sessoes.data.itens);
  const temOutras = linhas?.some((sessao) => !sessao.atual) === true;

  function confirmarEncerrar() {
    if (paraEncerrar === null) return;
    encerrar.mutate(
      { id: paraEncerrar.id },
      {
        onSuccess: () => {
          void (async () => {
            definirParaEncerrar(null);
            await atualizarLista();
            exibirToast({ tom: 'sucesso', titulo: 'Sessão encerrada.' });
          })();
        },
        onError: (erro) => {
          void (async () => {
            definirParaEncerrar(null);
            await atualizarLista();
            if (erro instanceof ErroApi && erro.codigo === 'IDENTIDADE_SESSAO_NAO_ENCONTRADA') {
              exibirToast({ tom: 'info', titulo: MENSAGEM_SESSAO_JA_ENCERRADA });
              return;
            }
            exibirToast({
              tom: 'erro',
              titulo: erro instanceof ErroApi ? erro.detail : 'Não foi possível encerrar a sessão.',
              codigoRastreio: erro instanceof ErroApi ? erro.rastreio : undefined,
            });
          })();
        },
      },
    );
  }

  function confirmarEncerrarOutras() {
    encerrarOutras.mutate(undefined, {
      onSuccess: () => {
        void (async () => {
          definirEncerrandoOutras(false);
          await atualizarLista();
          exibirToast({ tom: 'sucesso', titulo: 'As outras sessões foram encerradas.' });
        })();
      },
      onError: () => {
        definirEncerrandoOutras(false);
      },
    });
  }

  const colunas: ColunaTabela<SessaoResumo>[] = [
    {
      id: 'dispositivo',
      titulo: 'Dispositivo',
      celula: (sessao) => (
        <span className="flex flex-wrap items-center gap-2" title={sessao.agenteUsuario}>
          <span className="font-medium">{descreverAgente(sessao.agenteUsuario)}</span>
          {sessao.tipo === 'EXTENSAO' && <SeloStatus tom="info">Extensão do navegador</SeloStatus>}
          {sessao.atual && (
            <SeloStatus tom="sucesso" ponto>
              Esta sessão
            </SeloStatus>
          )}
        </span>
      ),
    },
    { id: 'ip', titulo: 'IP', celula: (sessao) => <span className="num">{sessao.ip}</span> },
    {
      id: 'criadaEm',
      titulo: 'Criada em',
      celula: (sessao) => formatarDataHora(sessao.criadaEm),
      ocultarNoCelular: true,
    },
    {
      id: 'ultimoUsoEm',
      titulo: 'Último uso',
      celula: (sessao) => formatarDataHora(sessao.ultimoUsoEm),
    },
    {
      id: 'expiraEm',
      titulo: 'Expira em',
      celula: (sessao) => formatarDataHora(sessao.expiraEm),
      ocultarNoCelular: true,
    },
    {
      id: 'acoes',
      titulo: <span className="sr-only">Ações</span>,
      alinhamento: 'direita',
      celula: (sessao) =>
        sessao.atual ? null : (
          <Botao
            tamanho="sm"
            variante="perigo"
            aria-label={`Encerrar sessão de ${descreverSessao(sessao)}`}
            onClick={() => {
              definirParaEncerrar(sessao);
            }}
          >
            Encerrar
          </Botao>
        ),
    },
  ];

  return (
    <>
      <Cartao
        titulo="Sessões ativas"
        subtitulo="Onde sua conta está conectada agora."
        preenchido={false}
        acoes={
          temOutras ? (
            <Botao
              tamanho="sm"
              onClick={() => {
                definirEncerrandoOutras(true);
              }}
            >
              Encerrar todas as outras
            </Botao>
          ) : undefined
        }
      >
        {sessoes.isError ? (
          <div className="p-[18px]">
            <AvisoErroApi erro={sessoes.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Sessões ativas"
            colunas={colunas}
            linhas={linhas}
            chaveLinha={(sessao) => sessao.id}
            carregando={sessoes.isPending}
            vazio={
              <EstadoVazio icone={<MonitorSmartphone size={18} />} titulo="Nenhuma sessão ativa" />
            }
          />
        )}
      </Cartao>
      <ConfirmacaoAcao
        aberto={paraEncerrar !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) definirParaEncerrar(null);
        }}
        titulo="Encerrar sessão"
        descricao={paraEncerrar === null ? undefined : descreverEncerramento(paraEncerrar)}
        rotuloConfirmar="Encerrar"
        variante="perigo"
        carregando={encerrar.isPending}
        aoConfirmar={confirmarEncerrar}
      />
      <ConfirmacaoAcao
        aberto={encerrandoOutras}
        aoMudarAberto={definirEncerrandoOutras}
        titulo="Encerrar todas as outras sessões"
        descricao="Todos os outros dispositivos vão precisar entrar de novo. Esta sessão continua aberta."
        rotuloConfirmar="Encerrar as outras"
        variante="perigo"
        carregando={encerrarOutras.isPending}
        aoConfirmar={confirmarEncerrarOutras}
      />
    </>
  );
}
