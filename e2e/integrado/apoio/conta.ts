import { randomInt, randomUUID } from 'node:crypto';
import {
  expect,
  test,
  type APIRequestContext,
  type APIResponse,
  type Page,
  type Response,
} from '@playwright/test';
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

const MAXIMO_TENTATIVAS_LIMITE = 3;

/**
 * Espera a janela do limite de autenticação por IP da API (10 por minuto) depois de um `429`:
 * usa o `Retry-After` e estende o tempo do teste na mesma medida.
 */
async function esperarJanelaDoLimite(resposta: {
  headers(): Record<string, string>;
}): Promise<void> {
  const esperaMs = (Number(resposta.headers()['retry-after'] ?? '60') + 1) * 1000;
  test.info().setTimeout(test.info().timeout + esperaMs);
  await new Promise((resolver) => setTimeout(resolver, esperaMs));
}

/** POST de autenticação que, no `429`, espera a janela do limite e tenta de novo. */
async function postRespeitandoLimite(
  requisicao: APIRequestContext,
  url: string,
  data: unknown,
): Promise<APIResponse> {
  for (let tentativa = 1; ; tentativa += 1) {
    const resposta = await requisicao.post(url, { headers: { Origin: URL_APP_INTEGRADO }, data });
    if (resposta.status() !== 429 || tentativa === MAXIMO_TENTATIVAS_LIMITE) return resposta;
    await esperarJanelaDoLimite(resposta);
  }
}

/**
 * Login pela tela `/entrar` já aberta: preenche e clica em "Entrar". Se a API responder `429`
 * (limite por IP gasto pelos testes anteriores), espera a janela e tenta de novo. Devolve a
 * resposta final do `POST /v1/autenticacao/login` para o teste conferir o resultado esperado.
 */
export async function entrarPelaTela(page: Page, email: string, senha: string): Promise<Response> {
  await page.getByLabel('E-mail').fill(email);
  const campoSenha = page.getByLabel('Senha', { exact: false }).first();
  for (let tentativa = 1; ; tentativa += 1) {
    await campoSenha.fill(senha);
    const [resposta] = await Promise.all([
      page.waitForResponse((r) => r.url().endsWith('/v1/autenticacao/login')),
      page.getByRole('button', { name: 'Entrar', exact: true }).click(),
    ]);
    if (resposta.status() !== 429 || tentativa === MAXIMO_TENTATIVAS_LIMITE) return resposta;
    await esperarJanelaDoLimite(resposta);
  }
}

/**
 * Cadastra pela API e confirma o e-mail pelo link do Mailpit. O cookie do `201` fica no
 * `requisicao` (use `page.request` para o navegador já sair autenticado, sem novo login:
 * economiza o limite de 10 autenticações por minuto por IP).
 */
export async function criarContaDeTeste(requisicao: APIRequestContext): Promise<ContaDeTeste> {
  const conta = novaContaDeTeste();
  const cadastro = await postRespeitandoLimite(
    requisicao,
    `${URL_API_LOCAL}/v1/autenticacao/cadastro`,
    { ...conta, tokenTurnstile: TOKEN_TURNSTILE_TESTE },
  );
  expect(cadastro.status(), await cadastro.text()).toBe(201);
  const link = await lerLinkDoEmail(conta.email, 'confirmacao');
  const token = new URL(link).searchParams.get('token');
  const confirmacao = await postRespeitandoLimite(
    requisicao,
    `${URL_API_LOCAL}/v1/autenticacao/email/confirmar`,
    { token },
  );
  expect(confirmacao.status(), await confirmacao.text()).toBe(200);
  return conta;
}
