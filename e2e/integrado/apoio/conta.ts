import { randomInt, randomUUID } from 'node:crypto';
import { expect, type APIRequestContext } from '@playwright/test';
import { TOKEN_TURNSTILE_TESTE } from '../../apoio/turnstile';
import { URL_API_LOCAL, URL_APP_INTEGRADO } from '../ambiente-integrado';
import { lerLinkDoEmail } from './mailpit';

export interface ContaDeTeste {
  nome: string;
  email: string;
  senha: string;
  documento: string;
}

function digito(base: number[], pesoInicial: number): number {
  const soma = base.reduce((total, numero, indice) => total + numero * (pesoInicial - indice), 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/** CPF válido aleatório (dígitos verificadores calculados). */
export function gerarCpf(): string {
  const base = Array.from({ length: 9 }, () => randomInt(10));
  if (base.every((numero) => numero === base[0])) base[0] = (base[0] ?? 0) === 9 ? 0 : 9;
  const primeiro = digito(base, 10);
  const segundo = digito([...base, primeiro], 11);
  return [...base, primeiro, segundo].join('');
}

const CARACTERES_SENHA = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Dados novos a cada chamada: e-mail `e2e-<uuid>@wabazsms.test`, senha de 20 caracteres. */
export function novaContaDeTeste(): ContaDeTeste {
  const senha = Array.from(
    { length: 20 },
    () => CARACTERES_SENHA[randomInt(CARACTERES_SENHA.length)],
  ).join('');
  return {
    nome: 'Pessoa de Teste',
    email: `e2e-${randomUUID()}@wabazsms.test`,
    senha,
    documento: gerarCpf(),
  };
}

/**
 * Cadastra pela API e confirma o e-mail pelo link do Mailpit. O cookie do `201` fica no
 * `requisicao` (use `page.request` para o navegador já sair autenticado, sem novo login:
 * economiza o limite de 10 autenticações por minuto por IP).
 */
export async function criarContaDeTeste(requisicao: APIRequestContext): Promise<ContaDeTeste> {
  const conta = novaContaDeTeste();
  const cadastro = await requisicao.post(`${URL_API_LOCAL}/v1/autenticacao/cadastro`, {
    headers: { Origin: URL_APP_INTEGRADO },
    data: { ...conta, tokenTurnstile: TOKEN_TURNSTILE_TESTE },
  });
  expect(cadastro.status(), await cadastro.text()).toBe(201);
  const link = await lerLinkDoEmail(conta.email, 'confirmacao');
  const token = new URL(link).searchParams.get('token');
  const confirmacao = await requisicao.post(`${URL_API_LOCAL}/v1/autenticacao/email/confirmar`, {
    headers: { Origin: URL_APP_INTEGRADO },
    data: { token },
  });
  expect(confirmacao.status(), await confirmacao.text()).toBe(200);
  return conta;
}
