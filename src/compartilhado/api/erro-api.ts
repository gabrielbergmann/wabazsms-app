import { z } from 'zod';
import {
  MENSAGEM_ERRO_INESPERADO,
  MENSAGEM_MUITAS_TENTATIVAS,
  MENSAGEM_SEM_CONEXAO,
  MENSAGEM_SEM_PERMISSAO,
} from './mensagens-padrao';

export interface ErroCampo {
  campo: string;
  mensagem: string;
}

/** Corpo Problem Details (RFC 9457) com as extensões do contrato comum entre API e app. */
const esquemaProblemDetails = z.object({
  title: z.string().optional(),
  status: z.number().optional(),
  detail: z.string().optional(),
  codigo: z.string().optional(),
  rastreio: z.string().optional(),
  erros: z.array(z.object({ campo: z.string(), mensagem: z.string() })).optional(),
  /** Só em `CARTEIRA_SALDO_INSUFICIENTE`: quanto falta recarregar (ADR-011 da spec 004 da API). */
  faltaCentavos: z.number().int().optional(),
});

const CODIGO_SEM_CONEXAO = 'SEM_CONEXAO';
const CODIGO_ERRO_INESPERADO = 'ERRO_INESPERADO';

interface DadosErroApi {
  status: number;
  codigo: string;
  detail: string;
  titulo?: string | undefined;
  rastreio?: string | undefined;
  erros?: ErroCampo[] | undefined;
  segundosParaTentarDeNovo?: number | undefined;
  faltaCentavos?: number | undefined;
}

/** Único tipo de erro lançado pelo cliente HTTP. A mensagem para o usuário é `detail`. */
export class ErroApi extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly detail: string;
  readonly titulo: string | undefined;
  readonly rastreio: string | undefined;
  readonly erros: readonly ErroCampo[];
  readonly segundosParaTentarDeNovo: number | undefined;
  /** Quanto falta recarregar, em centavos (`CARTEIRA_SALDO_INSUFICIENTE`). */
  readonly faltaCentavos: number | undefined;

  constructor(dados: DadosErroApi, opcoes?: ErrorOptions) {
    super(dados.detail, opcoes);
    this.name = 'ErroApi';
    this.status = dados.status;
    this.codigo = dados.codigo;
    this.detail = dados.detail;
    this.titulo = dados.titulo;
    this.rastreio = dados.rastreio;
    this.erros = dados.erros ?? [];
    this.segundosParaTentarDeNovo = dados.segundosParaTentarDeNovo;
    this.faltaCentavos = dados.faltaCentavos;
  }

  /** Erros por campo como mapa `campo -> mensagem`, para aplicar com setError. */
  get errosPorCampo(): Record<string, string> {
    return Object.fromEntries(this.erros.map((erro) => [erro.campo, erro.mensagem]));
  }

  get semConexao(): boolean {
    return this.codigo === CODIGO_SEM_CONEXAO;
  }

  static semConexao(causa: unknown): ErroApi {
    return new ErroApi(
      { status: 0, codigo: CODIGO_SEM_CONEXAO, detail: MENSAGEM_SEM_CONEXAO },
      { cause: causa },
    );
  }

  /** Converte uma resposta não OK (Problem Details ou não) em ErroApi. */
  static async deResposta(resposta: Response): Promise<ErroApi> {
    const segundosParaTentarDeNovo = lerRetryAfter(resposta.headers.get('Retry-After'));
    const corpo = await lerJson(resposta);
    const problema = esquemaProblemDetails.safeParse(corpo);
    const padrao = mensagemPadrao(resposta.status);

    if (!problema.success || problema.data.detail === undefined) {
      return new ErroApi({
        status: resposta.status,
        codigo: CODIGO_ERRO_INESPERADO,
        detail: padrao,
        segundosParaTentarDeNovo,
      });
    }
    const { detail, codigo, title, rastreio, erros, faltaCentavos } = problema.data;
    return new ErroApi({
      status: resposta.status,
      codigo: codigo ?? CODIGO_ERRO_INESPERADO,
      detail,
      titulo: title,
      rastreio,
      erros,
      segundosParaTentarDeNovo,
      faltaCentavos,
    });
  }
}

function mensagemPadrao(status: number): string {
  if (status === 429) return MENSAGEM_MUITAS_TENTATIVAS;
  if (status === 403) return MENSAGEM_SEM_PERMISSAO;
  return MENSAGEM_ERRO_INESPERADO;
}

async function lerJson(resposta: Response): Promise<unknown> {
  const texto = await resposta.text();
  if (texto === '') return undefined;
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    // Corpo que não é JSON (ex.: página HTML de proxy): tratado como erro sem Problem Details.
    return undefined;
  }
}

function lerRetryAfter(valor: string | null): number | undefined {
  if (valor === null) return undefined;
  const segundos = Number(valor);
  if (Number.isFinite(segundos) && segundos >= 0) return segundos;
  const data = Date.parse(valor);
  return Number.isNaN(data) ? undefined : Math.max(0, Math.ceil((data - Date.now()) / 1000));
}
