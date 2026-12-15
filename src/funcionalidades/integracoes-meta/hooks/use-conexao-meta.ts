import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  getListarBmsMetaQueryKey,
  getListarWabasMetaQueryKey,
  useConectarBmsMeta,
  useIniciarConexaoMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { invalidarRecurso } from '@/compartilhado/api/sse';
import { exibirToast } from '@/compartilhado/ui/toast';
import {
  avisosDaConexao,
  ehUrlDeLoginMeta,
  lerRetornoMeta,
  mensagemConectadas,
} from '../dominio/login-meta';

export const MENSAGEM_NAO_CONCLUIDA = 'Conexão com a Meta não concluída. Tente de novo.';

function avisarNaoConcluida() {
  exibirToast({ tom: 'erro', titulo: MENSAGEM_NAO_CONCLUIDA });
}

type Etapa = 'ocioso' | 'saindo' | 'conectando';

/**
 * Conectar ou reautorizar BMs (RF03 a RF08, ADR-011): o clique leva a página para o login da
 * Meta; na volta, o código sai da URL e vai uma única vez para a API. Código e `state` não
 * ficam no cache (`gcTime: 0` e `reset()`), no armazenamento nem no console.
 */
export function useConexaoMeta() {
  const queryClient = useQueryClient();
  const [busca, definirBusca] = useSearchParams();
  // Lido só na montagem: a volta da Meta sempre carrega a página de novo.
  const [retorno] = useState(() => lerRetornoMeta(busca));
  const [etapa, definirEtapa] = useState<Etapa>(
    retorno?.tipo === 'codigo' ? 'conectando' : 'ocioso',
  );
  const [erroApi, definirErroApi] = useState<unknown>(null);
  const [avisos, definirAvisos] = useState<string[]>([]);
  const retornoTratado = useRef(false);
  const opcoes = { gcTime: 0, meta: { erroTratadoNaTela: true } };
  const inicio = useIniciarConexaoMeta({
    mutation: {
      ...opcoes,
      onSuccess: ({ url }) => {
        if (ehUrlDeLoginMeta(url)) {
          window.location.assign(url);
          return;
        }
        definirEtapa('ocioso');
        avisarNaoConcluida();
      },
      onError: (erro) => {
        definirErroApi(erro);
        definirEtapa('ocioso');
      },
      onSettled: () => {
        inicio.reset();
      },
    },
  });
  const conexao = useConectarBmsMeta({
    mutation: {
      ...opcoes,
      onSuccess: (resultado) => {
        exibirToast({ tom: 'sucesso', titulo: mensagemConectadas(resultado.conexoes.length) });
        definirAvisos(avisosDaConexao(resultado));
        void invalidarRecurso(queryClient, getListarBmsMetaQueryKey()[0]);
        void invalidarRecurso(queryClient, getListarWabasMetaQueryKey()[0]);
      },
      onError: definirErroApi,
      onSettled: () => {
        definirEtapa('ocioso');
        conexao.reset();
      },
    },
  });

  function iniciar() {
    if (etapa !== 'ocioso') return;
    definirErroApi(null);
    definirAvisos([]);
    definirEtapa('saindo');
    inicio.mutate();
  }

  const tratarRetorno = useEffectEvent(() => {
    // O `state` vale uma vez: o efeito repetido do StrictMode não pode enviar de novo.
    if (retorno === null || retornoTratado.current) return;
    retornoTratado.current = true;
    definirBusca({}, { replace: true });
    if (retorno.tipo === 'recusado') avisarNaoConcluida();
    else conexao.mutate({ data: { codigo: retorno.codigo, estado: retorno.estado } });
  });

  useEffect(() => {
    tratarRetorno();
  }, []);

  useEffect(() => {
    // "Voltar" do navegador na página da Meta restaura esta tela como estava: libera o botão.
    const aoRestaurar = (evento: PageTransitionEvent) => {
      if (evento.persisted) definirEtapa('ocioso');
    };
    window.addEventListener('pageshow', aoRestaurar);
    return () => {
      window.removeEventListener('pageshow', aoRestaurar);
    };
  }, []);

  return {
    iniciar,
    /** Do clique até sair da página, e da volta até a resposta da API. */
    ocupado: etapa !== 'ocioso',
    conectando: etapa === 'conectando',
    /** Recusa da API no início ou na conexão (RF07), mostrada com o rastreio. */
    erroApi,
    /** O que ficou de fora da última conexão (RF06). */
    avisos,
  };
}
