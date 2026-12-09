import { z } from 'zod';
import type {
  AtualizarWebhookEntrada,
  CriarWebhookEntrada,
  Webhook,
} from '@/compartilhado/api/gerado/modelos';
import { CriarWebhookBody } from '@/compartilhado/api/gerado/zod/integracoes/integracoes.zod';
import { mensagensPorCampo } from '@/compartilhado/utilitarios/mensagens-formulario';
import { EVENTOS_WEBHOOK } from '../dominio/integracoes';

/**
 * "Novo webhook" e "Editar webhook" (RF28, RF32): URL, descrição e eventos do corpo gerado de
 * `POST /v1/integracoes/webhooks`. A descrição fica como texto (vazio = sem descrição). As
 * regras da URL (https pública, sem usuário e senha, tamanho) são da API
 * (`WEBHOOK_URL_NAO_PERMITIDA`, RF29).
 */
export const esquemaWebhook = z.object({
  url: z.string().trim().pipe(CriarWebhookBody.shape.url),
  descricao: CriarWebhookBody.shape.descricao.unwrap().unwrap(),
  eventos: CriarWebhookBody.shape.eventos,
});
export type ValoresWebhook = z.infer<typeof esquemaWebhook>;

export const CAMPOS_WEBHOOK = ['url', 'descricao', 'eventos'] as const;

export const VALORES_INICIAIS_WEBHOOK: ValoresWebhook = { url: '', descricao: '', eventos: [] };

export const mensagensWebhook = mensagensPorCampo({
  url: 'Informe a URL que vai receber os eventos, como https://seu-sistema.com.br/webhooks.',
  descricao: 'Use até 120 caracteres na descrição.',
  eventos: 'Escolha ao menos um evento.',
});

/** Valores do formulário a partir de um webhook salvo (edição). */
export function valoresDoWebhook(webhook: Webhook): ValoresWebhook {
  return { url: webhook.url, descricao: webhook.descricao ?? '', eventos: [...webhook.eventos] };
}

function descricaoOuNulo(descricao: string): string | null {
  const limpa = descricao.trim();
  return limpa === '' ? null : limpa;
}

/** Corpo do cadastro: sem `descricao` quando ela fica vazia. */
export function corpoNovoWebhook(valores: ValoresWebhook): CriarWebhookEntrada {
  const descricao = descricaoOuNulo(valores.descricao);
  return {
    url: valores.url,
    eventos: valores.eventos,
    ...(descricao !== null && { descricao }),
  };
}

function mesmosEventos(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((evento) => b.includes(evento));
}

/**
 * Corpo da edição só com o que mudou (RF32); descrição apagada vai como `null`. Os eventos
 * seguem a ordem do formulário.
 */
export function corpoEdicaoWebhook(
  original: Webhook,
  valores: ValoresWebhook,
): AtualizarWebhookEntrada {
  const descricao = descricaoOuNulo(valores.descricao);
  const eventos = EVENTOS_WEBHOOK.filter((evento) => valores.eventos.includes(evento));
  return {
    ...(valores.url !== original.url && { url: valores.url }),
    ...(descricao !== original.descricao && { descricao }),
    ...(!mesmosEventos(eventos, original.eventos) && { eventos }),
  };
}
