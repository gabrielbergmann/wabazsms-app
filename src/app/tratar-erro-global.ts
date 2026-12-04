import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  MENSAGEM_ERRO_INESPERADO,
  MENSAGEM_MUITAS_TENTATIVAS,
} from '@/compartilhado/api/mensagens-padrao';
import { exibirToast } from '@/compartilhado/ui/toast';

/** Telas de acesso: um 401 nelas é esperado e não leva de novo à entrada. */
export const ROTAS_ACESSO = [
  '/entrar',
  '/cadastro',
  '/esqueci-senha',
  '/redefinir-senha',
  '/confirmar-email',
  '/completar-cadastro',
  '/convites/aceitar',
] as const;

/** 403 de 2FA obrigatória: o da spec 003 da API e o da spec 010 (RF44 da spec 002). */
export const CODIGOS_SEGUNDO_FATOR_OBRIGATORIO: readonly string[] = [
  'ACESSO_SEGUNDO_FATOR_OBRIGATORIO',
  'IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO',
];

/** 403 de organização bloqueada pela Cronn (spec 003 da API; RF04 da spec 005 do app). */
export const CODIGO_ORGANIZACAO_BLOQUEADA = 'ORGANIZACAO_BLOQUEADA';

export const ROTULO_ATIVAR_SEGUNDO_FATOR = 'Ativar verificação em duas etapas';

export function ehRotaAcesso(caminho: string): boolean {
  return ROTAS_ACESSO.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`));
}

export interface MetaErro {
  erroTratadoNaTela?: boolean;
  sessaoPeloRoteador?: boolean;
}

export interface DependenciasTratamento {
  limparCache: () => void;
  navegar: (destino: string) => Promise<void>;
  /** Caminho atual com a busca (`/pedidos?pagina=2`). */
  caminhoAtual: () => string;
  /** Busca a sessão de novo (o 403 de 2FA pode vir de permissão que mudou). */
  recarregarSessao: () => void;
}

/**
 * Tratamento global de erro das consultas e mutações (RF18 e RF19 da spec 001, RF44 da 002):
 * 401 leva à entrada e limpa o cache; demais erros viram toast com o código de rastreio,
 * a menos que a tela trate o erro sozinha (`meta.erroTratadoNaTela`). 403 não encerra a sessão.
 */
export function criarTratadorErroGlobal({
  limparCache,
  navegar,
  caminhoAtual,
  recarregarSessao,
}: DependenciasTratamento) {
  let indoParaEntrada = false;

  async function irParaEntrada() {
    const atual = caminhoAtual();
    const caminho = atual.split('?')[0] ?? atual;
    if (indoParaEntrada || ehRotaAcesso(caminho)) return;
    indoParaEntrada = true;
    try {
      await navegar(`/entrar?voltar=${encodeURIComponent(atual)}`);
      // Depois de sair da tela, para nenhuma consulta refazer a busca no meio do caminho.
      limparCache();
    } finally {
      indoParaEntrada = false;
    }
  }

  return function tratarErroGlobal(erro: unknown, meta: MetaErro | undefined): void {
    if (erro instanceof ErroApi && erro.status === 401) {
      if (meta?.sessaoPeloRoteador === true) return;
      void irParaEntrada();
      return;
    }
    if (
      erro instanceof ErroApi &&
      erro.status === 403 &&
      CODIGOS_SEGUNDO_FATOR_OBRIGATORIO.includes(erro.codigo)
    ) {
      // Sessão mantida: leva à ativação e volta à página atual depois (RF44).
      recarregarSessao();
      const destino = `/conta/seguranca?obrigatoria=1&voltar=${encodeURIComponent(caminhoAtual())}`;
      exibirToast({
        tom: 'erro',
        titulo: erro.detail,
        codigoRastreio: erro.rastreio,
        acao: {
          rotulo: ROTULO_ATIVAR_SEGUNDO_FATOR,
          aoClicar: () => {
            void navegar(destino);
          },
        },
      });
      return;
    }
    if (
      erro instanceof ErroApi &&
      erro.status === 403 &&
      erro.codigo === CODIGO_ORGANIZACAO_BLOQUEADA
    ) {
      // Sessão mantida: a sessão nova traz o status e o layout mostra o aviso (RF04 da 005).
      recarregarSessao();
    }
    if (meta?.erroTratadoNaTela === true) return;
    if (!(erro instanceof ErroApi)) {
      exibirToast({ tom: 'erro', titulo: MENSAGEM_ERRO_INESPERADO });
      return;
    }
    exibirToast({
      tom: 'erro',
      titulo: erro.status === 429 ? MENSAGEM_MUITAS_TENTATIVAS : erro.detail,
      codigoRastreio: erro.rastreio,
    });
  };
}
