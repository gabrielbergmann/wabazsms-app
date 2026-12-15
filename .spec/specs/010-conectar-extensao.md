# Spec 010 — Página para conectar a extensão de navegador

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes do
> código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`) e da spec 002 do app (acesso e conta), e **depende da spec 012 da API**
> (`../wabazsms-api/.spec/specs/012-sessao-extensao.md`), que define contrato e regras. Quem
> abre esta página é a extensão (spec 001 do `wabazsms-extensao`).
> Respostas do Gabriel em 14/12/2026, já aplicadas: login no app, numa sessão só para a
> extensão, com atenção especial à segurança; spec antes do código.

| Campo | Valor |
|-------|-------|
| ID | 010 |
| Slug | `conectar-extensao` |
| Status | Concluída |
| Criada em | 2026-12-14 |
| Atualizada em | 2026-12-15 |
| Responsável | Gabriel |

## Objetivo

Dar ao cliente uma tela clara, dentro do app em que ele já entra, para autorizar a extensão a
ler os códigos dos pedidos abertos, e mostrar essa conexão na lista de sessões para que ele
possa encerrá-la.

## Contexto

A extensão não pede senha. Ela abre esta página, o cliente autoriza e a API devolve um endereço
com um código de 60 segundos, que o navegador entrega à extensão.

O que já existe e será reaproveitado:

- `exigirSessao` leva a `/entrar?voltar=<caminho e consulta>`, e o retorno funciona também
  depois do 2FA e do Google. Os parâmetros da extensão sobrevivem ao login.
- `exigirCadastroCompleto` leva a `/confirmar-email` ou `/completar-cadastro` **sem** guardar o
  caminho. Quem cair aí recomeça pela extensão.
- A página "Sessões" já lista e encerra sessões, com o dispositivo deduzido do navegador.
- A política de segurança do app já proíbe que ele seja aberto dentro de outra página.

## Escopo

**Dentro do escopo**
- Rota `/extensao/conectar`, com as situações de pronto, enviando, erro e cancelado.
- Navegação para o endereço devolvido pela API, só se for de extensão.
- Identificação da sessão da extensão na página "Sessões".
- Cliente Orval regenerado e testes.

**Fora do escopo**
- Divulgação ou link de instalação da extensão no app (ela ainda não está em loja).
- Escolher a organização nesta tela (vale a que está ativa).
- Mostrar no app se a extensão está instalada neste navegador.
- Guardar o destino em `/confirmar-email` e `/completar-cadastro`.

## Histórias de usuário

- **HU01** — Como cliente, quero autorizar a extensão com o login que já tenho, para não digitar
  a senha em outro lugar.
- **HU02** — Como cliente, quero saber exatamente o que a extensão poderá e não poderá fazer,
  para decidir com segurança.
- **HU03** — Como cliente, quero reconhecer a extensão na lista de sessões, para encerrá-la
  quando quiser.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Admin, Operador, Financeiro | Autorizam e encerram a conexão. |
| Extensão | Abre a página e recebe o retorno do navegador. |
| API (spec 012) | Cria o código e devolve o endereço. |

## Requisitos Funcionais (EARS)

Autorização

- **RF01** (HU01) — QUANDO a extensão abrir `/extensao/conectar` com `extensao`, `desafio` e
  `estado`, o app DEVE exigir sessão, cadastro completo e `pedidos:ler`, e mostrar a tela de
  autorização. Sem sessão, DEVE voltar a ela com os mesmos parâmetros depois do login. _(evento)_
- **RF02** (HU02) — A tela DEVE mostrar o nome e o e-mail do usuário, a organização ativa, o
  que a extensão poderá fazer ("Ver os números com pedido aberto e os códigos recebidos"), o que
  não poderá ("Comprar, cancelar ou ver seu saldo") e a duração ("Até 7 dias, ou 24 horas sem
  uso"). _(ubíquo)_
- **RF03** (HU02) — A tela DEVE avisar: "Só autorize se foi você quem clicou em Conectar na
  extensão." e "Sair do app não desconecta a extensão. Use Sessões para encerrar." _(ubíquo)_
- **RF04** (HU01) — QUANDO o usuário clicar em "Autorizar", o app DEVE chamar
  `POST /v1/extensao/autorizacoes` uma única vez, com o botão travado, e navegar para
  `enderecoRetorno`. Abrir a página NÃO DEVE autorizar nada sozinho. _(evento)_
- **RF05** (HU01) — SE `enderecoRetorno` não for `https`, com host formado pelo id da extensão
  que pediu a conexão (32 letras de `a` a `p`) seguido de `.chromiumapp.org`, ENTÃO o app NÃO DEVE navegar e DEVE mostrar o erro de
  conexão. (ADR-002) _(indesejado)_
- **RF06** (HU01) — QUANDO o usuário clicar em "Cancelar", o app DEVE mostrar "Nada foi
  autorizado. Pode fechar esta janela.", sem chamar a API. _(evento)_
- **RF07** (HU01) — SE faltar parâmetro ou ele estiver fora do formato da spec 012, ENTÃO o app
  DEVE mostrar "Abra esta página pelo botão Conectar da extensão." sem o botão "Autorizar".
  _(indesejado)_
- **RF08** (HU01) — SE a API recusar, ENTÃO o app DEVE mostrar o `detail` e o código de rastreio
  copiável; para `EXTENSAO_NAO_RECONHECIDA`, sem oferecer nova tentativa; nos demais erros, com
  "Tentar de novo". _(indesejado)_

Sessões

- **RF09** (HU03) — ONDE a sessão tiver `tipo: 'EXTENSAO'`, a página "Sessões" DEVE mostrar
  "Extensão do navegador" junto do navegador e do sistema, e a confirmação de encerramento DEVE
  dizer "A extensão vai parar de receber códigos neste navegador." _(opcional)_

## Requisitos Não-Funcionais

- **RNF01** — `enderecoRetorno`, `desafio` e `estado` não são guardados em cache do TanStack
  Query depois da navegação, nem em armazenamento do navegador, nem escritos no console (teste).
- **RNF02** — A tela funciona em janela de 400 px de largura, que é a de uma janela de login de
  extensão, sem rolagem horizontal (teste Playwright).
- **RNF03** — "Autorizar" e "Cancelar" são botões acessíveis por teclado, com o foco inicial no
  título, para que um Enter acidental não autorize (teste de componente).
- **RNF04** — Cobertura de pelo menos 80% nos arquivos tocados e de 100% na conferência do
  endereço e dos parâmetros.

## Design técnico

- Pasta nova `src/funcionalidades/extensao/`, com a página, as rotas e a conferência dos
  parâmetros e do endereço.
- A rota entra num grupo próprio sob `LayoutAcesso` (a moldura das telas de acesso), com as
  guardas de sessão, cadastro completo e `pedidos:ler`. Não usa o `LayoutPrincipal`: a janela é
  pequena e tem um propósito só.
- Componentes do catálogo: `Cartao`, `ListaChaveValor`, `Aviso`, `AvisoErroApi` e `Botao`.
- A página "Sessões" só acrescenta o rótulo por tipo e o texto da confirmação.
- A política de segurança de conteúdo do nginx não muda: a navegação não passa por
  `connect-src` nem por `form-action`, porque não há formulário enviado a outro host.

### Contratos (API / dados)

Consome da spec 012 da API:

- `POST /v1/extensao/autorizacoes` com `{ extensaoId, desafio, estado }`, que devolve
  `{ enderecoRetorno, expiraEm }`. O parâmetro `extensao` da página vira `extensaoId`.
- `SessaoResumo.tipo: 'APP' | 'EXTENSAO'` em `GET /v1/sessoes`.
- Erros `EXTENSAO_NAO_RECONHECIDA` (403) e `LIMITE_REQUISICOES_EXCEDIDO` (429).

Contrato com a extensão (spec 001 dela):
`/extensao/conectar?extensao=<id>&desafio=<S256>&estado=<aleatório>`.

### Integrações externas

Nenhuma além da API do WabazSMS.

## Dependências

- **Spec 012 da API** implementada, com o `openapi.json` novo.
- Spec 002 do app (login, 2FA, retorno seguro e página "Sessões").
- Nenhuma biblioteca nova.

## Decisões técnicas (ADRs)

### ADR-001 — Autorização sempre com um clique (atende: RF02, RF04)
- **Contexto:** qualquer site consegue abrir esta página no navegador do cliente.
- **Decisão:** nunca autorizar ao abrir, mesmo que o cliente já tenha autorizado antes.
- **Motivo:** o clique prova a intenção e mostra a organização certa. Descartado: lembrar a
  autorização (menos cliques, mas abre acesso sem o cliente ver).
- **Consequências:** um clique a cada conexão, inclusive depois de fechar o navegador.

### ADR-002 — O app confere o endereço, mesmo vindo da API (atende: RF05)
- **Contexto:** o app navega para fora levando um código.
- **Decisão:** aceitar só o formato de endereço de extensão.
- **Motivo:** segunda barreira contra redirecionamento aberto se a API for mal configurada.
  Descartado: confiar só na API.
- **Consequências:** navegador com outro formato de endereço exigirá mudar a regra.

## Riscos e trade-offs

- O navegador pode abrir a janela sem a sessão do app, e o cliente terá de entrar de novo →
  funciona pelo RF01; o comportamento por navegador é conferido no início da spec da extensão.
- Cliente novo cai em confirmar e-mail e perde os parâmetros → recomeça pela extensão (RF07). É
  raro, porque para usar a extensão ele já comprou um número.
- Cliente com várias organizações conecta a errada → a tela mostra a organização (RF02).

## Critérios de aceitação

- [x] (RF01) Sem sessão, abrir a página e entrar (com e sem 2FA) DEVE voltar à tela com os mesmos
  três parâmetros; usuário sem `pedidos:ler` NÃO DEVE ver a tela.
- [x] (RF02, RF03) A tela DEVE mostrar usuário, organização, permissões, duração e os dois avisos.
- [x] (RF04) Abrir a página NÃO DEVE gerar requisição de autorização; dois cliques seguidos em
  "Autorizar" DEVEM gerar uma só.
- [x] (RF05) `https://exemplo.com`, `http://<id>.chromiumapp.org`,
  `https://<id>.chromiumapp.org.exemplo.com` e `https://<id>.chromiumapp.org@exemplo.com` DEVEM
  ser recusados; o endereço correto DEVE navegar.
- [x] (RF06) "Cancelar" DEVE mostrar o texto do RF06 sem chamar a API.
- [x] (RF07) Falta de qualquer parâmetro DEVE esconder "Autorizar" e mostrar a orientação.
- [x] (RF08) `EXTENSAO_NAO_RECONHECIDA` DEVE mostrar o `detail` e o rastreio, sem "Tentar de
  novo"; 429 DEVE mostrar "Tentar de novo".
- [x] (RF09) Sessão da extensão DEVE aparecer como "Extensão do navegador" e poder ser encerrada.
- [x] (RNF02) Playwright em 400 px: a tela inteira sem rolagem horizontal.

## Plano de implementação

1. Esperar a spec 012 da API implementada e regenerar o Orval.
2. Conferência dos parâmetros e do endereço, com testes.
3. Página e rota `/extensao/conectar`.
4. Rótulo e confirmação na página "Sessões".
5. Vitest, Playwright integrado contra a API local e `pnpm check`.

## Skills relacionadas

- `.agents/skills/seguranca/` — redirecionamento seguro e nada em armazenamento do navegador.
- `.agents/skills/componentes-design/` — moldura, `Aviso`, `ListaChaveValor` e botões.
- `.agents/skills/consumo-api/` e `.agents/skills/formularios-erros/` — Orval e erros.
- `.agents/skills/arquitetura/` e `.agents/skills/convencoes/` — pasta nova e nomes.

## Perguntas em aberto

Nenhuma própria. A E1 da spec 012 da API (sair do app também desconectar a extensão) mudaria o
segundo aviso do RF03.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador de clarificação pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF ou RNF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
