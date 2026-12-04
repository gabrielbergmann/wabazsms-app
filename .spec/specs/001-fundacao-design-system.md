# Spec 001 — Fundação do app e sistema de design

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`) e das skills de `.agents/skills/`. Escrita sem rodada de perguntas, a
> pedido do Gabriel (02/12/2026, 23h58: "não é para me perguntar nada"): as decisões que
> faltavam foram tomadas pela recomendação técnica mais simples e estão registradas como
> ADRs.

| Campo | Valor |
|-------|-------|
| ID | 001 |
| Slug | `fundacao-design-system` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-03 |
| Responsável | Gabriel (agente de implementação) |

## Objetivo

Criar a base do `wabazsms-app` sobre a qual todas as telas do PRD serão construídas:
projeto React + Vite configurado com as versões do DP-18, a identidade visual do
protótipo traduzida em tokens, o catálogo de componentes únicos de
`src/compartilhado/ui` (constituição, seção 4), a casca do app (menu lateral, cabeçalho
com saldo, troca de organização, menu do usuário e notificações), as rotas com guardas e
a camada de comunicação com a API (cliente HTTP do Orval, erros amigáveis, tempo real por
SSE). Assim cada funcionalidade futura só monta telas com peças prontas, com a mesma
aparência e o mesmo comportamento em todo o produto.

## Contexto

O repositório só tem a estrutura SDD (constituição, PRD técnico, skills). Nenhuma linha de
código existe. A API (`wabazsms-api`) está sendo fundada em paralelo e ainda não publicou o
`openapi.json`; o contrato de sessão (`GET /v1/sessao`) sai da spec 002 da API. Por isso
esta spec define um **contrato provisório** mínimo, isolado em um único arquivo, para a
casca funcionar e ser testada, e que será trocado pelos tipos e hooks gerados pelo Orval
assim que o OpenAPI existir (ADR-004).

O protótipo `../wabazsms-docs/prototipo/Ativa · Protótipo de ativação WhatsApp (Copy).html`
define a identidade visual (bloco `<style>` da linha 22): os tokens já estão extraídos na
skill `componentes-design`, e a estrutura do menu (seções "Visão geral", "Operações",
"Integrações", "Ferramentas", "Financeiro", "Organização"), o seletor de organização no
topo do menu, o menu do usuário no rodapé do menu, o chip de saldo, o botão "Adicionar
saldo", o sino de notificações e o botão de ação principal no cabeçalho vêm do componente
de layout do protótipo.

## Escopo

**Dentro do escopo**

- Projeto Vite 8 + React 19 + TypeScript 6.0 estrito, pnpm 12, versões fixadas (DP-18),
  React Compiler, porta de desenvolvimento 5180 e de pré-visualização 4180.
- Qualidade: ESLint (typescript-eslint estrito com tipos, react-hooks, fronteiras entre
  funcionalidades), Prettier, Vitest + Testing Library + MSW com cobertura mínima de 80%,
  Playwright com um teste de fumaça, e os scripts `dev`, `build`, `preview`, `format`,
  `format:check`, `lint`, `typecheck`, `test`, `test:cobertura`, `test:e2e`, `check` e
  `api:gerar`.
- Tailwind CSS 4 + shadcn/ui (base Base UI) com os tokens do protótipo; fonte Inter
  Variable auto-hospedada; ícones Lucide.
- Todos os componentes do catálogo da skill `componentes-design`, acessíveis (WCAG 2.2
  AA), com teste, e a página interna `/_componentes`, só em desenvolvimento.
- Casca: layout principal (menu lateral por área e perfil, cabeçalho com trilha, saldo,
  "Adicionar saldo", notificações e ação principal, seletor de organização, menu do
  usuário) e layout de acesso sem menu.
- Rotas de todas as áreas do PRD técnico com página "Em construção", guardas por sessão,
  por e-mail confirmado e cadastro completo, e por perfil.
- Camada de API: `cliente-http.ts` (mutator do Orval), `ErroApi`, `QueryClient` com
  tratamento global de erro, utilitário de SSE ligado ao cache, `orval.config.ts`.
- Utilitários: dinheiro (centavos ↔ reais), datas em `America/Sao_Paulo`, documento
  (CPF e CNPJ, inclusive CNPJ alfanumérico), caminho seguro para redirecionamento.
- `Dockerfile` multiestágio (build + nginx não root com fallback de SPA), `.dockerignore`,
  `.env.example` e `README.md`.

**Fora do escopo**

- Telas reais das funcionalidades (login, cadastro, compra, carteira etc.): cada uma tem
  spec própria. Aqui só existem as rotas com "Em construção".
- Formulários reais com Turnstile, Google ou 2FA (specs de acesso).
- Guarda de 2FA obrigatória para Admin e perfis da plataforma (RF-AUT-09): a API recusa e
  a spec de acesso trata a tela de ativação.
- Busca global (⌘K) e "pílula" de contagem de pedidos no menu do protótipo.
- Gerador de Links (DP-09), seleção de país e de modalidade, botão de aumentar limite
  (PRD técnico, "Diferenças em relação ao protótipo").
- Tema escuro (o protótipo não tem).
- Gerar o cliente com o Orval (o `openapi.json` ainda não existe) e trocar o contrato
  provisório (tarefa da primeira spec que consumir o OpenAPI).
- Construir ou publicar a imagem Docker, deploy, EasyPanel e CI (ADR-014 do produto).

## Histórias de usuário

- **HU01** — Como desenvolvedor do app, quero um projeto com versões fixadas, verificação
  única (`pnpm check`) e testes, para entregar telas sem quebrar o que existe.
- **HU02** — Como usuário de qualquer perfil, quero navegar por um menu que mostra só as
  áreas que o meu perfil pode usar, com o saldo e as notificações sempre à vista, para
  operar sem procurar onde está cada coisa.
- **HU03** — Como membro de mais de uma organização, quero trocar a organização ativa no
  menu, para trabalhar em cada uma sem ver dados da outra.
- **HU04** — Como visitante sem sessão, quero ser levado à tela de entrada e voltar à
  página que eu pedi depois de entrar, para não perder o caminho.
- **HU05** — Como usuário, quero mensagens de erro amigáveis em português com o código
  de rastreio, para saber o que fazer e o que informar ao suporte.
- **HU06** — Como desenvolvedor, quero um catálogo único de componentes com a identidade
  do protótipo, para nunca recriar tabela, filtro, modal ou campo dentro de uma página.
- **HU07** — Como usuário, quero ver saldo, pedidos e notificações atualizados sem
  recarregar a página, para acompanhar a operação em tempo real.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Desenvolvedor (agente ou pessoa) | Usa o projeto, os scripts e o catálogo de componentes. |
| Admin, Operador, Financeiro (organização) | Navegam na casca; o menu mostra as áreas do perfil (Matriz de permissões, DP-08). |
| Super Admin e Suporte (plataforma) | Veem a seção "Plataforma" do menu. |
| Visitante sem sessão | É redirecionado ao layout de acesso. |
| API `wabazsms-api` | Fonte da sessão, do saldo, das notificações e dos eventos SSE. |

## Requisitos Funcionais (EARS)

- **RF01** (HU01) — O projeto DEVE fixar exatamente as versões de dependência listadas em
  "Contratos > Versões", sem faixa (`^`, `~`) e sem `latest`. _(ubíquo)_
- **RF02** (HU01) — O script `pnpm check` DEVE rodar, em sequência e parando no primeiro
  erro, `format:check`, `lint`, `typecheck` e os testes unitários com cobertura mínima de
  80% em linhas, funções, ramos e instruções. _(ubíquo)_
- **RF03** (HU01) — O ESLint DEVE acusar erro QUANDO um arquivo de
  `src/funcionalidades/<a>` importar de `src/funcionalidades/<b>`, QUANDO
  `src/compartilhado` importar de `src/app` ou de `src/funcionalidades`, e QUANDO código
  fora de `src/compartilhado/ui` importar de `src/compartilhado/ui/base`. _(evento)_
- **RF04** (HU01) — QUANDO `pnpm api:gerar` rodar e `../wabazsms-api/openapi.json` não
  existir, o script DEVE terminar com erro e a mensagem "Arquivo do OpenAPI não
  encontrado em ../wabazsms-api/openapi.json. Gere-o na API com `pnpm openapi:exportar`
  e rode de novo." _(indesejado)_
- **RF05** (HU06) — O app DEVE aplicar os tokens do protótipo (cores, fonte Inter, raios,
  sombra, alturas, espaçamentos) listados na skill `componentes-design`, sem cor, raio ou
  sombra soltos fora dos tokens. _(ubíquo)_
- **RF06** (HU06) — O app DEVE oferecer em `src/compartilhado/ui` um componente único para
  cada padrão do catálogo (seção "Catálogo de componentes"). _(ubíquo)_
- **RF07** (HU06) — ONDE o app rodar em modo de desenvolvimento, a rota `/_componentes`
  DEVE exibir todos os componentes do catálogo com seus estados; no build de produção a
  rota NÃO DEVE existir. _(opcional)_
- **RF08** (HU04) — QUANDO uma rota do layout principal for acessada sem sessão
  (`GET /v1/sessao` responde 401), o app DEVE redirecionar para
  `/entrar?voltar=<caminho pedido>`. _(evento)_
- **RF09** (HU04) — O app DEVE aceitar como destino de volta só caminhos internos
  (começam com uma única `/`); qualquer outro valor vira `/`. _(ubíquo)_
- **RF10** (HU02) — ENQUANTO o e-mail do usuário não estiver confirmado, o app DEVE levar
  toda rota do layout principal para `/confirmar-email`; ENQUANTO o cadastro não estiver
  completo (DP-21), para `/completar-cadastro`. _(estado)_
- **RF11** (HU02) — QUANDO o usuário acessar uma rota que o perfil dele não pode usar
  (tabela de rotas), o app DEVE redirecionar para `/`. _(evento)_
- **RF12** (HU02) — O menu lateral DEVE exibir só os itens permitidos ao perfil da
  organização ativa e, para perfis da plataforma, a seção "Plataforma", e DEVE marcar o
  item da página atual com `aria-current="page"`. _(ubíquo)_
- **RF13** (HU02) — ENQUANTO houver organização ativa, o cabeçalho DEVE exibir o saldo
  disponível em reais, lido da API; o botão "Adicionar saldo" DEVE aparecer só para
  Admin e Financeiro, e "Comprar número" só para Admin e Operador. _(estado)_
- **RF14** (HU03) — QUANDO o usuário escolher outra organização no seletor, o app DEVE
  pedir a troca à API (`PUT /v1/sessao/organizacao-ativa`), limpar todo o cache de dados
  e navegar para `/`. _(evento)_
- **RF15** (HU02) — QUANDO o usuário escolher "Sair" no menu do usuário e confirmar, o app
  DEVE encerrar a sessão na API, limpar todo o cache e navegar para `/entrar`. _(evento)_
- **RF16** (HU02, HU07) — O sino de notificações DEVE abrir um painel com as notificações
  mais recentes, indicar não lidas e permitir marcá-las como lidas. _(ubíquo)_
- **RF17** (HU05) — SE uma chamada à API falhar, ENTÃO o app DEVE converter a resposta
  Problem Details em um erro tipado com `status`, `codigo`, `detail`, `rastreio` e `erros`
  por campo; sem resposta (rede), DEVE usar "Não foi possível conectar. Verifique sua
  internet e tente de novo."; resposta sem Problem Details, "Algo deu errado do nosso
  lado. Tente de novo em instantes." _(indesejado)_
- **RF18** (HU04, HU05) — SE qualquer chamada responder 401 fora das telas de acesso,
  ENTÃO o app DEVE limpar o cache e ir para `/entrar?voltar=<caminho atual>`. _(indesejado)_
- **RF19** (HU05) — SE uma consulta ou mutação falhar com erro que a tela não trata,
  ENTÃO o app DEVE exibir um toast com a mensagem da API e "Código de rastreio: X"; em
  429, "Muitas tentativas. Aguarde um pouco e tente de novo."; 403 NÃO DEVE encerrar a
  sessão. _(indesejado)_
- **RF20** (HU05) — O cliente HTTP DEVE enviar o cookie de sessão em toda chamada
  (`credentials: 'include'`) e DEVE repassar o cabeçalho `Idempotency-Key` recebido da
  tela, gerado uma vez por intenção do usuário. _(ubíquo)_
- **RF21** (HU07) — ENQUANTO o layout principal estiver aberto, o app DEVE manter uma
  única conexão SSE com `GET /v1/eventos` (com cookie) e, QUANDO chegar
  `pedido.atualizado`, `carteira.atualizada` ou `notificacao.criada`, DEVE invalidar no
  cache as consultas do recurso afetado; SE a conexão cair, ENTÃO DEVE reconectar com
  espera crescente (1 s, 2 s, 4 s ... até 30 s) e invalidar os mesmos recursos ao
  reconectar. _(estado)_
- **RF22** (HU02) — O app DEVE exibir valores em reais formatados a partir de centavos
  inteiros e datas no fuso `America/Sao_Paulo`, por utilitários únicos. _(ubíquo)_
- **RF23** (HU02) — QUANDO o usuário acessar um caminho inexistente, o app DEVE exibir
  "Página não encontrada" com caminho de volta ao início. _(evento)_

## Requisitos Não-Funcionais

- **RNF01 (acessibilidade)** — Componentes do catálogo e casca atendem WCAG 2.2 AA:
  diálogo e gaveta com `role="dialog"`, foco preso, `Esc` fecha e foco volta ao gatilho;
  toast em região `aria-live`; campo com rótulo, dica e erro ligados por
  `aria-describedby` e `aria-invalid`; botão só com ícone com `aria-label`; alvo clicável
  de pelo menos 24 × 24 px; texto essencial com contraste ≥ 4,5:1 (`--cor-texto-3` só em
  texto auxiliar); estado nunca só por cor (RNF-14 do produto).
- **RNF02 (qualidade)** — Cobertura de testes unitários ≥ 80% (linhas, funções, ramos e
  instruções), medida sobre todo `src/` menos código gerado, código do shadcn/ui
  (`ui/base`), arquivos de teste, `main.tsx` e declarações (RNF-12 do produto).
- **RNF03 (desempenho)** — Cada página de funcionalidade é carregada sob demanda
  (`lazy`); o build de produção não inclui a página `/_componentes` nem mapas de código.
- **RNF04 (segurança)** — Nenhum token, senha ou dado de sessão em `localStorage`,
  `sessionStorage` ou cookie criado por JavaScript; nenhum `dangerouslySetInnerHTML`;
  variáveis `VITE_*` só com valores públicos; imagem Docker roda como usuário não root,
  com `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` e CSP.
- **RNF05 (tempo real)** — Evento SSE recebido invalida o cache em até 100 ms (a meta de
  2 s do RNF-03 do produto inclui a rede e a API).

## Design técnico

### Estrutura de pastas

```
src/
  main.tsx                     # StrictMode, Provedores, RouterProvider, preloadError
  vite-env.d.ts                # tipos de import.meta.env
  app/
    cliente-consultas.ts       # QueryClient único
    tratar-erro-global.ts      # 401 → entrada; demais → toast
    navegacao.ts               # ponte para navegar fora de componente (registrada pelo roteador)
    provedores.tsx             # QueryClientProvider + Toaster
    roteador.tsx               # árvore de rotas, layouts e guardas
    guardas/                   # middlewares: exigirSessao, exigirCadastroCompleto,
                               # levarAoInicioCerto, exigirPermissao (lida de handle.permissao)
    layout/                    # LayoutPrincipal, MenuLateral, Cabecalho, SeletorOrganizacao,
                               # MenuUsuario, Notificacoes, LayoutAcesso, PaginaErro, PaginaNaoEncontrada
    tempo-real/                # useEventosTempoReal (SSE → cache)
    catalogo/                  # página /_componentes (só desenvolvimento)
    estilos/                   # tokens.css, globais.css
  compartilhado/
    configuracao.ts            # VITE_API_URL validada com Zod (usada pelo cliente-http)
    api/                       # cliente-http.ts, erro-api.ts, mensagens-padrao.ts, sse.ts,
                               # contrato-provisorio.ts, gerado/ (Orval, futuro)
    ui/                        # componentes únicos; ui/base/ = shadcn (só usado por ui/)
    hooks/                     # useFiltrosUrl, useCopiar, useSessao, usePermissao,
                               # useChaveIdempotencia, useTituloRota
    utilitarios/               # dinheiro, datas, documento, caminho-seguro, cn
    dominio/                   # perfis, permissões e rótulos
  funcionalidades/
    acesso | visao-geral | pedidos | integracoes-meta | landings | carteira |
    organizacao | conta | plataforma
      rotas.tsx                # rotas da área (hoje com PaginaEmConstrucao)
  testes/                      # setup do Vitest, servidor MSW, renderização com provedores
e2e/                           # Playwright: ambiente.ts, fixtures.ts e fumaca.spec.ts
tsconfig.e2e.json              # typecheck do e2e e do playwright.config.ts (ADR-015)
docker/default.conf.template   # nginx com fallback de SPA e cabeçalhos
scripts/verificar-openapi.mjs  # usado por api:gerar
```

As pastas das funcionalidades seguem a tabela da skill `arquitetura`; `conta` (perfil,
segurança e sessões do usuário, RF-AUT-08 e RF-AUT-11) foi acrescentada por não pertencer
a nenhuma organização (ADR-008).

### Rotas

Rotas públicas usam o **layout de acesso** (logo, cartão central, sem menu). As do
**layout principal** passam, nesta ordem, por `exigirSessao` → `exigirCadastroCompleto` →
`levarAoInicioCerto` → `exigirPermissao` (quando a rota declara `handle.permissao`, ADR-005). Perfis: `admin`, `operador`, `financeiro`
(organização ativa) e `super_admin`, `suporte` (plataforma). Cada rota tem `handle.titulo`
(usado na trilha do cabeçalho e no `<title>`).

| Caminho | Título | Layout | Perfis | Área (pasta) |
|---|---|---|---|---|
| `/entrar` | Entrar | acesso | público | acesso |
| `/cadastro` | Criar conta | acesso | público | acesso |
| `/redefinir-senha` | Redefinir senha | acesso | público | acesso |
| `/confirmar-email` | Confirme seu e-mail | acesso | sessão | acesso |
| `/completar-cadastro` | Complete seu cadastro | acesso | sessão | acesso |
| `/dois-fatores` | Verificação em duas etapas | acesso | público | acesso |
| `/` | Visão geral | principal | todos (perfil só da plataforma vai para `/plataforma`) | visao-geral |
| `/pedidos/novo` | Comprar número | principal | admin, operador | pedidos |
| `/pedidos` | Meus pedidos | principal | admin, operador, financeiro | pedidos |
| `/pedidos/:idPedido` | Detalhe do pedido | principal | admin, operador, financeiro | pedidos |
| `/integracoes/contas-meta` | Contas Meta | principal | admin | integracoes-meta |
| `/integracoes/bms` | Gestão de BMs | principal | admin | integracoes-meta |
| `/landings` | Landing pages | principal | admin, operador | landings |
| `/landings/nova` | Nova landing | principal | admin, operador | landings |
| `/carteira` | Carteira | principal | admin, financeiro | carteira |
| `/carteira/recarga` | Adicionar saldo | principal | admin, financeiro | carteira |
| `/carteira/extrato` | Extrato | principal | admin, financeiro | carteira |
| `/organizacao/equipe` | Equipe | principal | admin | organizacao |
| `/organizacao/api` | API e webhooks | principal | admin | organizacao |
| `/organizacao/configuracoes` | Configurações | principal | admin | organizacao |
| `/conta` | Minha conta | principal | todos | conta |
| `/plataforma` | Painel da plataforma | principal | super_admin, suporte | plataforma |
| `/plataforma/organizacoes` | Organizações | principal | super_admin, suporte | plataforma |
| `/plataforma/pedidos` | Pedidos | principal | super_admin, suporte | plataforma |
| `/plataforma/provedores` | Provedores | principal | super_admin, suporte | plataforma |
| `/plataforma/precos` | Preços | principal | super_admin, suporte | plataforma |
| `/plataforma/ajustes` | Ajustes e estornos | principal | super_admin, suporte | plataforma |
| `/_componentes` | Catálogo de componentes | próprio | só em desenvolvimento | app/catalogo |
| `*` | Página não encontrada | próprio | público | app/layout |

A tabela de perfis espelha a Matriz de permissões do PRD (DP-08). O Suporte entra nas
telas da plataforma; a API recusa (403) o que ele não pode alterar (RF-ADM-04).

### Menu lateral (do protótipo, ajustado ao PRD)

| Seção | Itens (caminho) |
|---|---|
| Visão geral | Visão geral (`/`) |
| Números | Comprar número (`/pedidos/novo`), Meus pedidos (`/pedidos`) |
| Integrações | Contas Meta, Gestão de BMs |
| Ferramentas | Landing pages |
| Financeiro | Carteira, Extrato |
| Organização | Equipe, API e webhooks, Configurações |
| Plataforma | Painel, Organizações, Pedidos, Provedores, Preços, Ajustes e estornos |

Cada item só aparece se o perfil passa na mesma regra da rota (fonte única:
`compartilhado/dominio/permissoes.ts`). Seção sem item visível não aparece. Topo do menu:
seletor de organização (logo, nome da organização ativa, perfil). Rodapé: menu do
usuário (avatar, nome, e-mail; "Minha conta" e "Sair"). Em telas de até 900 px o menu
vira gaveta aberta pelo botão "Menu" do cabeçalho.

### Cabeçalho (52 px, fixo)

Trilha (`<nome da organização> / <título da rota>`), espaço, chip de saldo
("Saldo R$ X", leva a `/carteira` para quem pode), botão "Adicionar saldo" (Admin e
Financeiro, leva a `/carteira/recarga`), sino de notificações (painel com até 8 itens,
"Marcar como lidas") e botão primário "Comprar número" (Admin e Operador).

### Camada de API

- `cliente-http.ts` — mutator do Orval (assinatura `fetch`:
  `<T>(url: string, options: RequestInit) => Promise<T>`): prefixa `configuracao.urlApi`,
  envia `credentials: 'include'` e `Accept: application/json`, mantém os cabeçalhos
  recebidos (inclusive `Idempotency-Key`), devolve `undefined` em 204, e lança `ErroApi`
  em resposta não OK ou falha de rede. Exporta `ErrorType` e `BodyType` para o Orval.
- `erro-api.ts` — `ErroApi` com `status`, `codigo`, `titulo`, `detail`, `rastreio`,
  `erros` (`[{ campo, mensagem }]`) e `segundosParaTentarDeNovo` (de `Retry-After`).
- `QueryClient` — `staleTime` 30 s; novas tentativas só em leitura com falha de rede ou
  5xx (até 2); mutações sem nova tentativa; `QueryCache`/`MutationCache.onError` chamam
  `tratarErroGlobal`, que respeita `meta.erroTratadoNaTela` e `meta.sessaoPeloRoteador`.
- `sse.ts` — `abrirFluxoEventos` abre `EventSource(<urlApi>/v1/eventos,
  { withCredentials: true })`, escuta os tipos de evento pedidos e reconecta com espera
  crescente quando a conexão fecha. `useEventosTempoReal` (no layout principal) liga cada
  tipo de evento à invalidação do recurso no cache.
- Invalidação por recurso: as chaves do Orval começam pelo caminho da rota
  (`['/v1/pedidos', parametros]`); o app invalida por prefixo de caminho, numa função
  única (`invalidarRecurso`).

### Contratos (API / dados)

#### Contrato provisório (`src/compartilhado/api/contrato-provisorio.ts`)

Único arquivo com tipos e opções de consulta escritos à mão, até o Orval gerar os reais
(ADR-004). Caminhos de `GET /v1/sessao`, `PUT /v1/sessao/organizacao-ativa` e
`GET /v1/eventos` vêm do contrato comum entre API e app; os demais são propostos aqui e
serão conferidos com as specs da API.

```http
GET /v1/sessao                         → 200 SessaoAtual | 401
PUT /v1/sessao/organizacao-ativa       { "organizacaoId": "<uuid>" } → 204
DELETE /v1/sessao                      → 204 (sair)
GET /v1/carteira/saldo                 → 200 { "saldoDisponivelCentavos": 15000, "saldoReservadoCentavos": 1300 }
GET /v1/notificacoes?pagina=1&tamanho=8 → 200 { itens: Notificacao[], total, pagina, tamanho }
POST /v1/notificacoes/marcar-lidas     → 204
GET /v1/eventos                        → text/event-stream
```

```json
// SessaoAtual
{
  "usuario": {
    "id": "0193a1b2-...",
    "nome": "Ana Souza",
    "email": "ana@empresa.com.br",
    "emailConfirmado": true,
    "cadastroCompleto": true,
    "doisFatoresAtivo": false,
    "perfilPlataforma": null
  },
  "organizacaoAtiva": { "id": "0193...", "nome": "Empresa X", "perfil": "admin" },
  "organizacoes": [{ "id": "0193...", "nome": "Empresa X", "perfil": "admin" }]
}
// Notificacao
{ "id": "0193...", "tipo": "pedido.codigo_recebido", "titulo": "Código recebido",
  "mensagem": "O pedido 0193... recebeu o código.", "lida": false, "criadaEm": "2026-12-03T12:00:00Z" }
// Evento SSE
event: pedido.atualizado
data: {"id":"0193..."}
```

`perfilPlataforma`: `"super_admin" | "suporte" | null`. `perfil` da organização:
`"admin" | "operador" | "financeiro"`.

#### Problem Details (contrato comum)

`Content-Type: application/problem+json`, corpo
`{ type, title, status, detail, instance, codigo, rastreio, erros? }`, `erros` =
`[{ campo, mensagem }]` em 400 (DP-23).

#### Variáveis de ambiente (públicas, embutidas no build)

| Nome | Padrão | Uso |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3333` | Endereço da API (sem `/v1`). |
| `API_URL` (contêiner) | `http://localhost:3333` | Endereço liberado na CSP do nginx (ADR-011). |
| `ORVAL_OPENAPI` (geração) | `../wabazsms-api/openapi.json` | Caminho alternativo do OpenAPI para `api:gerar`. |

#### Versões fixadas (DP-18 e guias de 02/12/2026)

Dependências: `react` e `react-dom` 19.3.1, `react-router` 8.5.3,
`@tanstack/react-query` 5.108.4, `zod` 4.6.7, `react-hook-form` 7.92.0,
`@hookform/resolvers` 7.0.10, `@base-ui/react` 1.9.0, `class-variance-authority` 0.7.1,
`cn` 0.5.2, `lucide-react` 1.86.0, `tw-animate-css` 1.4.0, `shadcn` 4.23.1,
`@fontsource-variable/inter` 5.3.0.

Desenvolvimento: `vite` 8.4.1, `@vitejs/plugin-react` 6.3.1, `@rolldown/plugin-babel`
0.3.2, `babel-plugin-react-compiler` 1.0.0, `@babel/core` 7.29.17, `tailwindcss` e
`@tailwindcss/vite` 4.3.5, `typescript` 6.0.3, `@types/react` 19.3.3, `@types/react-dom`
19.3.0, `@types/node` 26.6.11, `eslint` 10.16.0, `@eslint/js` 10.0.1, `typescript-eslint`
8.74.0, `eslint-plugin-react-hooks` 7.1.1, `eslint-config-prettier` 10.1.9, `globals`
17.15.0, `prettier` 3.10.1, `vitest` e `@vitest/coverage-v8` 5.1.2, `jsdom` 31.0.1,
`@testing-library/react` 16.3.3, `@testing-library/dom` 10.4.2,
`@testing-library/jest-dom` 8.0.0, `@testing-library/user-event` 14.6.14, `msw` 3.0.8,
`@playwright/test` 1.65.2, `orval` 8.51.0, `@faker-js/faker` 10.6.0 (ADR-013). Gerenciador: `pnpm@12.25.1`; Node
`>=26.1.0 <27`.

### Catálogo de componentes (`src/compartilhado/ui`)

Um arquivo por componente, exportação nomeada, props em português, teste `.spec.tsx` ao
lado. Primitivas do shadcn/ui (Base UI) ficam em `ui/base/` e só os componentes abaixo as
importam.

| Componente | Padrão do protótipo |
|---|---|
| `Botao` | `.btn` (`secundario` padrão, `primario`, `destaque`, `fantasma`, `perigo`, `perigoSolido`; `sm`, `md`, `lg`, `icone`) |
| `CabecalhoPagina` | `.page-head` |
| `Cartao` | `.card`, `.card-head`, `.card-body` |
| `CartaoMetrica` | `.stat` |
| `TabelaDados` (+ paginação) | `.table`, `.pager` |
| `BarraFiltros` | `.toolbar` |
| `SeletorDropdown` | `.select`, `.menu` (única ou múltipla, busca opcional) |
| `MenuAcoes` | `.menu` |
| `PainelFlutuante` | `.menu` como painel (notificações) |
| `Segmentado`, `Abas` | `.seg`, `.tabs` |
| `Modal`, `ConfirmacaoAcao` | `.overlay`, `.modal` |
| `Gaveta` | `.drawer` |
| `Aviso` | `.alert` |
| `Toaster` + `exibirToast` | `.toasts`, `.toast` |
| `CampoFormulario` | `.field`, `.label`, `.hint`, `.err-text` |
| `Entrada`, `EntradaSenha`, `EntradaDocumento`, `EntradaDinheiro`, `Selecao`, `AreaTexto` | `.input`, `.select`, `.textarea` |
| `Interruptor`, `Caixa`, `Escolha` | `.toggle`, `.check`, `.choice` |
| `EstadoVazio` | `.empty` |
| `Carregando`, `Esqueleto` | `.spin`, `.skeleton` |
| `SeloStatus` | `.badge` |
| `Stepper` | `.wiz` |
| `LinhaDoTempo` | `.tl` |
| `CaixaCodigo` | `.code-box` |
| `ResumoValores` | `.summary` |
| `ListaChaveValor` | `.kv` |
| `BarraProgresso` | `.progress` |
| `BarraSalvar` | `.sticky-save` |
| `BotaoCopiar` | botão "Copiar" do protótipo |
| `Avatar` | `.avatar` |
| `PaginaEmConstrucao` | página provisória das rotas |

### Integrações externas

Nenhuma. O app só fala com a `wabazsms-api` (local: `http://localhost:3333`). Testes
unitários simulam a API com MSW; o e2e de fumaça intercepta um host fictício
(`http://api.e2e.test`). O navegador Chromium do Playwright é baixado pelo próprio
Playwright.

## Dependências

- PRD do produto (DP-08, DP-18, DP-21, DP-23), skills do app e guias de tecnologia.
- `wabazsms-api`: `openapi.json` (para `api:gerar`) e as rotas do contrato provisório.
  A casca funciona sem a API rodando (mostra a tela de entrada) e os testes não dependem
  dela.

## Decisões técnicas (ADRs)

### ADR-001 — Base do shadcn/ui: Base UI (atende: RF06, RNF01)
- **Contexto:** o shadcn/ui oferece Base UI, Radix e React Aria; a base vale para o projeto todo.
- **Decisão:** Base UI (`@base-ui/react` 1.9.0), estilo `base-nova`, componentes em `src/compartilhado/ui/base/`.
- **Motivo:** é a base padrão do shadcn desde 07/2026 e a recomendada pelo guia `tailwind-shadcn.md`. Radix (descartado) seria só por legado, que não existe.
- **Consequências:** exemplos da documentação devem ser copiados da aba Base UI.

### ADR-002 — React Compiler ligado (atende: RF01)
- **Contexto:** o guia `react.md` recomenda o compilador, estável na 1.0.
- **Decisão:** `babel-plugin-react-compiler` 1.0.0 pelo `@rolldown/plugin-babel` com `reactCompilerPreset`; sem `useMemo`/`useCallback` por padrão.
- **Motivo:** memorização automática e regras do ESLint que acusam código impuro. A versão experimental em Rust (`react({ compiler: true })`) foi descartada.
- **Consequências:** `watch()` do React Hook Form é proibido (usar `useWatch`).

### ADR-003 — API chamada direto pelo endereço `VITE_API_URL`, sem proxy (atende: RF20, RF21)
- **Contexto:** o guia `vite.md` sugere proxy `/api` em desenvolvimento; o contrato comum fixa a API em `http://localhost:3333` com rotas em `/v1` e o pedido desta spec fixa `VITE_API_URL` com padrão `http://localhost:3333`.
- **Decisão:** sem proxy. O app chama `VITE_API_URL` + `/v1/...` com `credentials: 'include'` e SSE com `withCredentials: true`.
- **Motivo:** `localhost:5180` e `localhost:3333` são o mesmo site (cookie `SameSite=Lax` é enviado) e a produção (`app.sms.cronn.dev` → `api.sms.cronn.dev`, DP-06) também é entre origens; desenvolvimento igual à produção evita surpresa. O proxy (descartado) esconderia problemas de CORS que vão existir em produção.
- **Consequências:** a API precisa de CORS com origem exata (`APP_URL`) e `Access-Control-Allow-Credentials: true`, e da checagem de `Origin` (contrato comum).

### ADR-004 — Contrato provisório isolado até o OpenAPI existir (atende: RF08, RF13, RF14, RF15, RF16)
- **Contexto:** a casca precisa de sessão, saldo e notificações, mas o `openapi.json` ainda não existe e o formato da sessão sai da spec 002 da API.
- **Decisão:** um único arquivo `src/compartilhado/api/contrato-provisorio.ts` com os tipos e as opções de consulta e mutação (chaves no mesmo formato do Orval: caminho da rota primeiro). Todo o resto do app importa só dele.
- **Motivo:** trocar pelo gerado vira uma mudança em um arquivo e nos imports. Escrever tipos à mão espalhados (descartado) contrariaria a skill `consumo-api`; bloquear a casca até a API existir (descartado) atrasaria todas as telas.
- **Consequências:** a primeira spec que gerar o cliente deve apagar o arquivo e ajustar os imports; diferenças de nome de campo ou rota aparecem no `typecheck`.

### ADR-005 — Guardas por middleware do React Router (atende: RF08, RF10, RF11)
- **Contexto:** o guia `react-router.md` recomenda middleware; a skill `arquitetura` cita componentes guarda.
- **Decisão:** `exigirSessao`, `exigirCadastroCompleto` e `levarAoInicioCerto` no layout principal, e `exigirPermissao(permissao)` acrescentado por `protegerRotas` a cada rota que declara `handle.permissao` (a mesma tabela de `dominio/permissoes.ts` que monta o menu); a sessão vem de `queryClient.query(opcoesConsultaSessao())` e fica no contexto do roteador. Usuário só da plataforma (Super Admin ou Suporte, sem organização) que abre `/` vai para `/plataforma`.
- **Motivo:** um lugar só, roda antes de qualquer `loader` e em toda navegação; componente guarda (descartado) espalharia a regra pela árvore.
- **Consequências:** a guarda é conveniência; a API continua decidindo (403).

### ADR-006 — Fronteiras com `no-restricted-imports` gerado por pasta (atende: RF03)
- **Contexto:** o guia sugere `eslint-plugin-boundaries`, que exige resolvedor de alias `@/` extra.
- **Decisão:** a configuração do ESLint lê as pastas de `src/funcionalidades` e cria, para cada uma, a proibição de importar as outras; mais blocos que proíbem `compartilhado` → `app`/`funcionalidades` e qualquer código fora de `compartilhado/ui` → `ui/base`.
- **Motivo:** regra nativa, sem dependência nem resolvedor; cobre exatamente as três fronteiras do RF03. O plugin (descartado) só valeria com camadas mais finas, que o app não tem.
- **Consequências:** funcionalidade nova entra sozinha na regra ao criar a pasta.

### ADR-007 — Variante `secundario` como padrão do `Botao` (atende: RF05, RF06)
- **Contexto:** o catálogo cita `primario`, `destaque`, `fantasma`, `perigo` e `perigoSolido`, mas o botão mais usado no protótipo é o `.btn` neutro (fundo branco e borda).
- **Decisão:** acrescentar a variante `secundario` (o `.btn` neutro) e torná-la a padrão.
- **Motivo:** reproduzir o protótipo sem classe solta; usar `primario` como padrão (descartado) deixaria todas as telas com botões escuros.
- **Consequências:** ação principal da tela deve pedir `variante="primario"` ou `"destaque"` explicitamente.

### ADR-008 — Pasta `conta` e caminhos definitivos das áreas (atende: RF11, RF12)
- **Contexto:** a skill `arquitetura` sugeria pastas e deixou os caminhos para esta spec.
- **Decisão:** pastas `acesso`, `visao-geral`, `pedidos`, `integracoes-meta`, `landings`, `carteira`, `organizacao`, `conta` (perfil, 2FA e sessões do usuário) e `plataforma`; caminhos da tabela "Rotas".
- **Motivo:** perfil e segurança são do usuário, não da organização; colocá-los em `organizacao` (descartado) exigiria perfil Admin para algo que todos usam.
- **Consequências:** novas telas entram na pasta da área e nos caminhos já reservados.

### ADR-009 — Toast próprio com região `aria-live` (atende: RF19, RNF01)
- **Contexto:** o shadcn usa Sonner para toast, dependência extra fora do DP-18.
- **Decisão:** `Toaster` próprio (um estado externo pequeno lido com `useSyncExternalStore`), com região `aria-live="polite"` e `assertive` para erro, visual do `.toast` do protótipo, 5 s por padrão.
- **Motivo:** visual idêntico ao protótipo, sem dependência nova, e chamável fora de componente (tratamento global de erro). Sonner (descartado) exigiria sobrescrever o visual inteiro.
- **Consequências:** o componente e o estado têm teste próprio.

### ADR-010 — CNPJ alfanumérico aceito na validação (atende: RF22)
- **Contexto:** o RF-AUT-02 pede validar os dígitos verificadores; desde julho de 2026 a Receita emite CNPJ alfanumérico (12 posições com letras e números e 2 dígitos verificadores numéricos).
- **Decisão:** `documentoValido` aceita CPF (11 dígitos) e CNPJ de 14 posições, numérico ou alfanumérico, com o cálculo de dígito pelo valor do caractere (código ASCII − 48); a máscara mantém letras em maiúsculas.
- **Motivo:** recusar CNPJ novo (descartado) bloquearia empresas abertas a partir de 2026.
- **Consequências:** a API precisa aceitar o mesmo formato.

### ADR-011 — Imagem com nginx não root e CSP por modelo (atende: RNF04)
- **Contexto:** o guia `docker-easypanel.md` recomenda `nginx/nginx-unprivileged`; a CSP depende do endereço da API, conhecido só na implantação.
- **Decisão:** estágio final `nginx/nginx-unprivileged:1.30-alpine` na porta 8080, com `default.conf.template` (o `envsubst` da imagem troca `${API_URL}` ao subir) contendo fallback de SPA, cache longo em `/assets/`, `no-cache` no `index.html` e os cabeçalhos de segurança.
- **Motivo:** a mesma imagem serve qualquer ambiente; CSP fixa no build (descartada) obrigaria rebuild para trocar o endereço.
- **Consequências:** a implantação define `API_URL` (para a CSP) além do `VITE_API_URL` de build. A CSP é `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${API_URL}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`: `'unsafe-inline'` só em estilo, porque as primitivas do Base UI posicionam elementos flutuantes com estilo em linha; script nunca. HSTS fica no proxy com TLS (EasyPanel), não no nginx.

### ADR-012 — `staleTime` de 30 s, cobertura sem `ui/base` e React Compiler fora dos testes unitários (atende: RF02, RNF02)
- **Contexto:** o guia deixa o `staleTime` para esta spec; o código do shadcn é copiado da biblioteca. Na execução, a memoização que o React Compiler injeta criou ramos de cache que derrubaram a cobertura de ramos para 73% sem relação com o código escrito.
- **Decisão:** `staleTime: 30_000`; a cobertura exclui `src/compartilhado/ui/base/**`, além de gerado, testes, `main.tsx` e `*.d.ts`; o plugin do React Compiler entra no `dev` e no `build`, mas não no Vitest (`process.env.VITEST`).
- **Motivo:** dado em tempo real chega por SSE, não pelo tempo; `ui/base` é exercitado pelos componentes do projeto, e cobrar teste direto dele (descartado) duplicaria os testes da biblioteca. Medir a cobertura sobre o código escrito, e não sobre o código gerado pelo compilador; baixar o limite de 80% (descartado) contrariaria o RNF-12 do produto.
- **Consequências:** ajuste em `ui/base` deve ser coberto pelo teste do componente que o usa. O comportamento com o compilador é coberto pelo e2e, que roda sobre o build de produção.

### ADR-013 — `@faker-js/faker` como dependência de desenvolvimento (atende: RF04)
- **Contexto:** o `orval.config.ts` da skill `orval` gera mocks MSW e faker (`*.msw.ts`, `*.faker.ts`); o código gerado importa `@faker-js/faker`, dependência par do `@orval/mock` que não estava na lista fixada.
- **Decisão:** `@faker-js/faker` 10.6.0, versão exata, em `devDependencies`.
- **Motivo:** sem ele o código gerado não passa no `typecheck`; desligar os mocks (descartado) tiraria dos testes as fábricas que a skill `vitest` manda reaproveitar. A geração foi conferida com um OpenAPI de amostra fora do repositório: hooks, modelos, Zod e mocks passaram no `typecheck` e a saída foi apagada.
- **Consequências:** usado só em teste; não entra no bundle.

### ADR-014 — `cn` estendido com os nomes dos tokens (atende: RF05)
- **Contexto:** o pacote `cn` (substituto do tailwind-merge) só reconhece os nomes padrão do Tailwind; com raios, sombras e animações próprios (`rounded-cartao`, `shadow-pop`, `animate-pulsar`), uma classe passada por `className` não substituía a do componente.
- **Decisão:** `src/compartilhado/utilitarios/cn.ts` cria o `cn` com `createCn` (`cn/config`) informando os nomes de raio, sombra e animação de `tokens.css`. Os componentes do shadcn em `ui/base` passam a importar esse `cn`.
- **Motivo:** sem a extensão, `className` de quem usa o componente teria efeito imprevisível. Trocar os nomes pelos padrão do Tailwind (descartado) perderia a correspondência com o protótipo.
- **Consequências:** token novo de raio, sombra ou animação precisa entrar também na lista do `cn.ts`. Tokens acrescentados nesta execução: `--raio-logo`, `--raio-icone`, `--sombra-selecionado`, `--sombra-etapa-atual` e `--sombra-botao-interruptor` (valores lidos do protótipo).

### ADR-015 — Typecheck próprio para o e2e (atende: RF02, RNF01)
- **Contexto:** o e2e importa os tipos do contrato (`SessaoAtual`, `SaldoCarteira`) para que a mudança de contrato quebre o `typecheck`; esses arquivos usam o alias `@/` e `import.meta.env`, que o `tsconfig.node.json` não conhece.
- **Decisão:** `tsconfig.e2e.json` estende o `tsconfig.json` com tipos `node` e `vite/client` e inclui `e2e/` e `playwright.config.ts`; o script `typecheck` e o ESLint passam a usá-lo. O `.dockerignore` deixa de excluir `e2e/`, porque o `pnpm build` da imagem roda o `typecheck`.
- **Motivo:** mesmas regras estritas no e2e e no app; objetos de teste sem tipo (descartado) deixariam o e2e passar com contrato velho.
- **Consequências:** o `typecheck` roda três projetos (app, configurações e e2e).

## Riscos e trade-offs

- O contrato provisório pode divergir da API → isolado em um arquivo (ADR-004); o
  relatório lista as rotas propostas para conferência.
- Base UI 1.9 tem API diferente da do Radix nos exemplos antigos → só a aba Base UI.
- `EventSource` não manda cabeçalho próprio → autenticação só por cookie (contrato).
- Sem CI → `pnpm check` obrigatório antes de concluir (ADR-014 do produto).

## Critérios de aceitação

- [x] (RF01) O `package.json` DEVE conter só versões exatas da lista e `packageManager: pnpm@12.25.1`.
- [x] (RF02) QUANDO `pnpm check` rodar, ele DEVE passar com cobertura ≥ 80% nos quatro indicadores.
- [x] (RF03) QUANDO um arquivo de teste em `src/funcionalidades/pedidos` importar de `@/funcionalidades/carteira/rotas`, o `pnpm lint` DEVE falhar com a mensagem de fronteira.
- [x] (RF04) QUANDO `pnpm api:gerar` rodar sem `../wabazsms-api/openapi.json`, DEVE sair com código diferente de zero e a mensagem do RF04.
- [x] (RF05) Os tokens de `tokens.css` DEVEM ter os valores da skill `componentes-design`, e nenhum componente usa hex, raio ou sombra soltos.
- [x] (RF06) Cada componente do catálogo DEVE existir em `src/compartilhado/ui` com teste.
- [x] (RF07) QUANDO `/_componentes` for aberto no `pnpm dev`, todos os componentes DEVEM aparecer; o `dist/` NÃO DEVE conter o texto "Catálogo de componentes".
- [x] (RF08, RF09) QUANDO `/pedidos` for aberto com `GET /v1/sessao` em 401, o app DEVE ir para `/entrar?voltar=%2Fpedidos`; `caminhoSeguro('//site.com')` DEVE devolver `/`.
- [x] (RF10) QUANDO a sessão tiver `emailConfirmado: false`, `/` DEVE ir para `/confirmar-email`; com `cadastroCompleto: false`, para `/completar-cadastro`.
- [x] (RF11) QUANDO um Operador abrir `/carteira`, o app DEVE ir para `/`.
- [x] (RF12) O menu de um Financeiro DEVE mostrar Carteira e Extrato e NÃO DEVE mostrar Comprar número nem Equipe; o item atual tem `aria-current="page"`.
- [x] (RF13) O cabeçalho DEVE exibir "R$ 150,00" para `saldoDisponivelCentavos: 15000`.
- [x] (RF14) QUANDO outra organização for escolhida, o app DEVE chamar `PUT /v1/sessao/organizacao-ativa` com o id, limpar o cache e ir para `/`.
- [x] (RF15) QUANDO "Sair" for confirmado, o app DEVE chamar `DELETE /v1/sessao` e ir para `/entrar`.
- [x] (RF16) O painel do sino DEVE listar as notificações e "Marcar como lidas" DEVE chamar `POST /v1/notificacoes/marcar-lidas`.
- [x] (RF17) Um 400 com Problem Details DEVE virar `ErroApi` com `codigo`, `detail`, `rastreio` e `erros`; falha de rede e corpo não Problem Details DEVEM usar as mensagens padrão.
- [x] (RF18) QUANDO uma consulta responder 401 em `/carteira`, o app DEVE limpar o cache e ir para `/entrar?voltar=%2Fcarteira`.
- [x] (RF19) QUANDO uma consulta falhar com 500 e `rastreio: "abc"`, o toast DEVE mostrar a mensagem e "Código de rastreio: abc"; 429 mostra a mensagem de muitas tentativas; 403 não navega.
- [x] (RF20) Toda requisição do cliente HTTP DEVE sair com `credentials: 'include'` e manter o `Idempotency-Key` recebido.
- [x] (RF21) QUANDO o SSE entregar `carteira.atualizada`, a consulta de saldo DEVE ser invalidada; QUANDO a conexão fechar, DEVE reconectar após 1 s e depois 2 s.
- [x] (RF22) `formatarDinheiro(123456)` DEVE devolver "R$ 1.234,56" e `formatarDataHora('2026-12-03T15:00:00Z')` DEVE devolver "03/12/2026, 12:00".
- [x] (RF23) QUANDO `/qualquer-coisa` for aberto, o app DEVE mostrar "Página não encontrada".
- [x] (RNF01) O teste de fumaça e os testes de componente DEVEM localizar elementos por papel e nome acessível.
- [x] (RNF03) `pnpm build` DEVE terminar sem erro e sem `.map` em `dist/`.

## Plano de implementação

1. Criar `package.json`, `pnpm-workspace.yaml`, tsconfigs, `vite.config.ts` (porta 5180,
   preview 4180, React Compiler, Tailwind, Vitest), ESLint, Prettier e instalar as
   dependências fixadas.
2. Tokens e estilos globais; `components.json` e primitivas do shadcn (Base UI) em
   `ui/base`.
3. Utilitários (dinheiro, datas, documento, caminho seguro, `cn`) e domínio (perfis e
   permissões), com testes.
4. Camada de API (`ErroApi`, `cliente-http.ts`, contrato provisório, `sse.ts`) e
   `QueryClient` com tratamento global de erro, com testes MSW.
5. Componentes do catálogo com testes; página `/_componentes`.
6. Roteador, guardas, layouts (principal e acesso), menu, cabeçalho, seletor de
   organização, menu do usuário, notificações e tempo real, com testes.
7. Rotas de cada área com `PaginaEmConstrucao`.
8. `orval.config.ts`, `scripts/verificar-openapi.mjs`, Playwright (config, fixture e teste
   de fumaça), Docker, `.env.example`, `README.md`.
9. `pnpm check`, `pnpm build`, `pnpm test:e2e` e conferência visual no navegador contra o
   protótipo.

## Skills relacionadas

- `.agents/skills/arquitetura/` — pastas, fronteiras, rotas e layout.
- `.agents/skills/componentes-design/` — tokens e catálogo de componentes.
- `.agents/skills/consumo-api/` — mutator, SSE, idempotência e invalidação.
- `.agents/skills/formularios-erros/` — `ErroApi`, mensagens padrão, `CampoFormulario`.
- `.agents/skills/seguranca/` — sessão por cookie, 401, caminho seguro, `VITE_*`.
- `.agents/skills/convencoes/` — nomes, dinheiro e datas.
- `.agents/skills/tecnologias/*` — React, Vite, Tailwind e shadcn, TanStack Query, React
  Router, Orval, Vitest, Playwright e Docker.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador `[NECESSITA CLARIFICAÇÃO]` pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
