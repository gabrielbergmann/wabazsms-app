# Spec 006 — Integração Meta: BMs, WABAs e ativação na WABA

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), das skills de `.agents/skills/`, das specs 001 a 003 do app e das specs
> 006 e 007 da API (`../wabazsms-api/.spec/specs/`). Escrita sem rodada de perguntas, a
> pedido do Gabriel (02/12/2026, 23h58: "não é para me perguntar nada"): as decisões que
> faltavam foram tomadas pela recomendação técnica mais simples e estão registradas como
> ADRs.

| Campo | Valor |
|-------|-------|
| ID | 006 |
| Slug | `meta-waba` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-15 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Permitir que a organização conecte as suas contas da Meta (Business Manager e WABAs) pelo
Login do Facebook para Empresas, sem informar número, acompanhe limites, qualidade e saúde das BMs e, ao comprar um número,
peça que ele seja ativado direto numa WABA, vendo cada etapa da ativação no detalhe do
pedido (RF-META-01 a RF-META-06, HU07 do PRD).

## Contexto

A spec 001 do app reservou as rotas `/integracoes/contas-meta` e `/integracoes/bms` com
`PaginaEmConstrucao`, só para `ADMIN`. A spec 003 do app deixou no formulário de compra
(`/pedidos/novo`) o campo opcional `ativacaoWaba` no esquema, a linha "Ativar na WABA" no
resumo e na confirmação, e o espaço da seção de WABA entre "Nível" e "Resumo da compra"; no
detalhe do pedido (`/pedidos/:idPedido`), o espaço do cartão de ativação (ADR-004 da 003).

Na API, a spec 007 conecta as BMs trocando o código do Login do Facebook para Empresas por
token e lendo as BMs e WABAs marcadas, sincroniza BMs, WABAs e números, executa a ativação do número do pedido
(adicionar na WABA, pedir código por SMS, confirmar com o código recebido no pedido,
registrar com PIN) e publica `pedido.atualizado` a cada etapa. Sem as credenciais do app da
Meta, a integração fica desativada (`GET /v1/meta/configuracao` com `habilitado: false`,
DP-11), e é assim que ela roda no ambiente local e nos testes.

O protótipo (`../wabazsms-docs/prototipo/`) tem "Contas Meta" ("Business Portfolios e WABAs
conectados à sua organização.", "Conectar conta Meta", "Nenhuma conta conectada",
Reautorizar, Sincronizar, Desconectar, "Desconectar conta Meta?") e "Gestão de BMs" ("Visão
consolidada dos Business Managers, WABAs e limites de disparo da API oficial da Meta.",
filtros "Todas as BMs" e "Todos os limites", colunas Qualidade, Números, Status). Itens do
protótipo sem contrato ("Solicitar aumento", "Uso nas últimas 24h", Gerador de Links) ficam
fora (ver "Fora do escopo").

## Escopo

**Dentro do escopo**

- Leitura da configuração da Meta e estado desativado (botão desabilitado e aviso).
- `/integracoes/contas-meta`: conectar BMs pelo Login do Facebook para Empresas (página
  inteira, com retorno na própria tela), listar BMs, reautorizar, sincronizar e desconectar.
- `/integracoes/bms`: visão consolidada das BMs e WABAs com limite, saúde, situação e
  quantidade de números, com filtros.
- `/integracoes/bms/:idBm`: detalhe somente leitura da BM com WABAs e números (limite,
  qualidade, status, nome verificado, saúde, situação da conta).
- Compra com ativação na WABA: seção "Ativar numa WABA" em `/pedidos/novo` (WABA disponível
  e nome de exibição), em `src/funcionalidades/pedidos/componentes/ativacao-waba/`.
- Acompanhamento da ativação no detalhe do pedido: etapas, erro, e "Ver PIN" para Admin.
- Mudanças transversais: tabela de rotas e `permissoes.ts` (Operador vê as telas da Meta),
  mapa SSE, mapas de rótulos da Meta.

**Fora do escopo**

- Gerador de Links do WhatsApp (DP-09; não está no PRD).
- Tela própria "Números" da WABA fora do detalhe da BM, troca de nome de exibição, troca de
  PIN, remoção de número na Meta (spec 007 da API não oferece).
- "Solicitar aumento" de limite e "Uso nas últimas 24h" do protótipo (sem contrato).
- Webhooks da Meta e a fila de ativação (só na API).
- Ativar na WABA um número comprado antes, fora do fluxo de compra (DP-11: a pessoa compra
  um número novo pelo fluxo normal com a opção marcada).
- Painel da Cronn sobre Meta (spec 008 do app, se houver contrato).
- Teste com o app real da Meta: o ambiente local e o e2e rodam com a integração desativada.

## Histórias de usuário

- **HU01** — Como Admin, quero conectar a BM da minha empresa com poucos cliques, para usar as
  minhas WABAs na plataforma sem copiar token à mão.
- **HU02** — Como Admin ou Operador, quero ver as BMs, WABAs e números com limite, qualidade e
  saúde, para saber onde posso ativar números e quando há problema.
- **HU03** — Como Admin, quero reautorizar, sincronizar e desconectar uma BM, para manter a
  conexão em dia ou encerrá-la.
- **HU04** — Como Admin ou Operador, quero comprar um número já pedindo a ativação numa WABA,
  para ter o número pronto no WhatsApp Business sem trabalho manual.
- **HU05** — Como membro que acompanha o pedido, quero ver em que etapa a ativação está e o
  motivo de uma falha, para saber o que fazer.
- **HU06** — Como Admin, quero ver o PIN de duas etapas de um número ativado, para registrá-lo
  em outro lugar se a Meta pedir.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Admin (`meta:ler`, `meta:gerenciar`) | Conecta, reautoriza, desconecta, vê PIN; tudo que o Operador faz. |
| Operador (`meta:ler`) | Vê BMs, WABAs e números, sincroniza, compra com ativação e acompanha. |
| Financeiro | Não vê as telas da Meta; no detalhe do pedido não vê o cartão de ativação. |
| Meta (Login do Facebook para Empresas) | Página da Meta em que o Admin marca as BMs e as contas do WhatsApp; volta com o código. |
| API `wabazsms-api` | Spec 007 (Meta) e spec 006 (pedido com `ativacaoWaba`). |

## Requisitos Funcionais (EARS)

Configuração e conexão

- **RF01** (HU01) — QUANDO a tela Contas Meta abrir, o app DEVE ler `GET /v1/meta/configuracao`
  e, SE `habilitado` for falso, ENTÃO DEVE exibir o `Aviso` "A integração com a Meta não está
  configurada neste ambiente.", manter "Conectar conta Meta" desabilitado. _(evento/indesejado)_
- **RF02** (HU01) — O botão "Conectar conta Meta" DEVE aparecer só para quem tem `meta:gerenciar`
  em `organizacaoAtiva.permissoes`; ENQUANTO `organizacaoAtiva.exigeSegundoFator` for `true`,
  ele DEVE ficar desabilitado com o `Aviso` "Ative a verificação em duas etapas para conectar
  contas da Meta." e o link "Ativar verificação em duas etapas" para
  `/conta/seguranca?obrigatoria=1&voltar=%2Fintegracoes%2Fcontas-meta`. _(ubíquo/estado)_
- **RF03** (HU01) — QUANDO o Admin clicar em "Conectar conta Meta" com a integração habilitada,
  o app DEVE chamar `POST /v1/meta/conexoes/inicio` e levar a página inteira para a `url`
  devolvida. _(evento)_
- **RF04** (HU01) — O app SÓ DEVE navegar para endereço `https` de `www.facebook.com`; SE a
  `url` for outra, ENTÃO DEVE exibir "Conexão com a Meta não concluída. Tente de novo.".
  _(ubíquo/indesejado)_
- **RF05** (HU01) — QUANDO a tela abrir com `code` e `state` na URL (retorno da Meta), o app
  DEVE tirá-los da URL na hora e chamar `POST /v1/meta/conexoes` com `{ codigo, estado }` uma
  única vez, mostrando "Conectando as BMs que você marcou na Meta…" até a resposta. _(evento)_
- **RF06** (HU01) — QUANDO a API confirmar, o app DEVE exibir o toast "Conta Meta conectada."
  (ou "N contas Meta conectadas."), invalidar `/v1/meta/bms` e `/v1/meta/wabas` e, SE
  `contasIgnoradas` for maior que zero ou alguma BM vier com `contasLidas: false`, exibir um
  `Aviso` dizendo o que ficou de fora e como incluir. _(evento)_
- **RF07** (HU01) — SE a tela abrir com `error` na URL (a pessoa cancelou na Meta), ENTÃO o app
  DEVE limpar a URL e exibir o toast "Conexão com a Meta não concluída. Tente de novo." sem
  chamar a API; SE a API recusar o início ou a conexão, ENTÃO DEVE exibir o `detail` num
  `Aviso` da tela, com o código de rastreio. _(indesejado)_
- **RF08** (HU01) — O app NÃO DEVE gravar o código nem o `state` em armazenamento do navegador,
  no console ou no cache de mutações, nem deixá-los na URL depois de lidos. _(ubíquo)_

BMs, WABAs e números

- **RF09** (HU02) — A tela Contas Meta DEVE listar as BMs de `GET /v1/meta/bms` em cartões com
  nome, `metaBmId`, status ("Conectada" ou "Exige reautorização"), conectada em, última
  sincronização e `erroSincronizacao` quando houver; sem BMs, DEVE exibir `EstadoVazio`
  "Nenhuma conta conectada". _(ubíquo)_
- **RF10** (HU03) — ENQUANTO uma BM estiver `EXIGE_REAUTORIZACAO`, o cartão DEVE exibir o `Aviso`
  "A Meta pediu uma nova autorização. Reautorize para voltar a ativar números nesta conta." e,
  para quem tem `meta:gerenciar`, a ação "Reautorizar", que refaz o fluxo dos RF03 a RF07.
  _(estado)_
- **RF11** (HU03) — QUANDO alguém com `meta:ler` escolher "Sincronizar", o app DEVE chamar
  `POST /v1/meta/bms/{id}/sincronizar`, exibir o toast "Sincronização solicitada. Os dados
  são atualizados em instantes." e desabilitar a ação por 60 segundos naquela BM. _(evento)_
- **RF12** (HU03) — QUANDO o Admin confirmar "Desconectar" (título "Desconectar conta Meta?",
  tom perigo), o app DEVE chamar `DELETE /v1/meta/bms/{id}`, exibir o `aviso` devolvido pela
  API num `Modal` informativo e invalidar `/v1/meta/bms` e `/v1/meta/wabas`; SE responder 409
  `META_BM_COM_ATIVACAO_EM_ANDAMENTO`, ENTÃO DEVE exibir o `detail` no diálogo.
  _(evento/indesejado)_
- **RF13** (HU02) — A tela Gestão de BMs DEVE exibir em `TabelaDados` uma linha por WABA (de
  `GET /v1/meta/bms/{id}` de cada BM listada), com BM, WABA, limite de mensagens, saúde,
  situação da conta, disponibilidade para ativação (com `motivoIndisponivel`) e status da BM,
  filtrável por BM e por limite pela URL. _(ubíquo)_
- **RF14** (HU02) — QUANDO alguém abrir `/integracoes/bms/:idBm`, o app DEVE exibir os dados da
  BM (limite, máximo de números, status, datas) e, para cada WABA, uma `TabelaDados` de
  números de `GET /v1/meta/wabas/{id}/numeros` com número, nome verificado e situação do
  nome, qualidade, status, saúde, limite e sincronizado em; SE a BM não existir (404
  `META_BM_NAO_ENCONTRADA`), ENTÃO DEVE exibir `EstadoVazio` "Conta Meta não encontrada" com
  volta à lista. _(evento/indesejado)_
- **RF14b** (HU02) — SE a BM não tiver WABA, ENTÃO o detalhe DEVE exibir "Sem contas de WhatsApp
  nesta BM" com o link "Criar conta na Meta" (tela de contas do WhatsApp daquela BM, em nova aba), os
  passos da criação, "Sincronizar" (RF11) e a orientação de conectar de novo se a conta nova não
  aparecer; e, na volta do login, "Contas Meta" DEVE avisar quais BMs não têm WABA. Nenhum passo
  DEVE pedir a compra de um número. _(indesejado)_
- **RF14c** (HU02) — QUANDO quem tem `meta:ler` escolher "Adicionar WABA" no cartão da BM ou no
  detalhe de uma BM que já tem WABA, o app DEVE abrir um `Modal` com o link, os passos do RF14b e
  "Sincronizar", que fecha a janela quando a API aceita o pedido; a ação só aparece com a BM
  "Conectada". O detalhe também DEVE oferecer "Sincronizar". _(evento)_
- **RF14a** (HU02) — SE a saúde da WABA for `BLOCKED`, ENTÃO o detalhe da BM DEVE exibir um `Aviso`
  de alerta dizendo que, segundo a Meta, a conta não consegue enviar mensagens agora, com cada
  item de `motivosSaude` (descrição e solução, no idioma da Meta) ou, sem itens, a orientação de
  abrir o Gerenciador do WhatsApp. _(indesejado)_
- **RF15** (HU02) — Qualidade, saúde, situação da conta e status DEVEM ser exibidos com
  `SeloStatus` com texto (por exemplo, qualidade `GREEN` "Alta", `YELLOW` "Média", `RED`
  "Baixa"), nunca só com cor; valor desconhecido DEVE aparecer como "Desconhecido" em tom
  neutro. _(ubíquo)_

Compra com ativação

- **RF16** (HU04) — ONDE a pessoa tiver `meta:ler` e a configuração estiver habilitada,
  `/pedidos/novo` DEVE exibir, entre "Nível" e "Resumo da compra", o cartão "Ativar numa WABA"
  com o `Interruptor` "Ativar o número numa WABA", desligado por padrão. _(opcional)_
- **RF17** (HU04) — QUANDO o `Interruptor` for ligado, o app DEVE carregar
  `GET /v1/meta/wabas?disponivelParaAtivacao=true` e exibir a `Selecao` "WABA" (nome da WABA e
  da BM) e a `Entrada` "Nome de exibição" (3 a 80 caracteres, sem quebra de linha); sem WABA
  disponível, DEVE exibir o `Aviso` "Nenhuma WABA disponível para ativação." com o link
  "Ver contas Meta". _(evento)_
- **RF17a** (HU04) — SE a WABA escolhida tiver saúde `BLOCKED`, ENTÃO o cartão DEVE exibir o mesmo
  `Aviso` do RF14a e informar que, se a Meta recusar o número, a ativação falha e o pedido
  continua. A compra DEVE seguir permitida. _(indesejado)_
- **RF18** (HU04) — QUANDO a compra for enviada com o `Interruptor` ligado e os campos válidos, o
  formulário DEVE preencher `ativacaoWaba` com `{ wabaId, nomeExibicao }`; com o `Interruptor`
  desligado, `ativacaoWaba` DEVE ficar nulo e não ser enviado. _(evento)_
- **RF19** (HU04) — SE a criação do pedido responder `PEDIDO_ATIVACAO_WABA_INDISPONIVEL`,
  `META_WABA_INDISPONIVEL`, `META_BM_EXIGE_REAUTORIZACAO`, `META_BM_LIMITE_NUMEROS`,
  `META_WABA_NAO_ENCONTRADA` ou `META_NOME_EXIBICAO_INVALIDO`, ENTÃO o app DEVE exibir o
  `detail` no cartão "Ativar numa WABA" (no campo nome para o último), recarregar a lista de
  WABAs e manter o restante do formulário. _(indesejado)_

Acompanhamento

- **RF20** (HU05) — QUANDO o detalhe de um pedido com `ativacaoWaba` abrir para quem tem
  `meta:ler`, o app DEVE ler `GET /v1/meta/ativacoes?pedidoId=` com o id do pedido e exibir o
  cartão "Ativação na WABA" com WABA, nome de exibição, número, status e a `LinhaDoTempo` das
  etapas com o horário de cada uma (`etapas`). _(evento)_
- **RF21** (HU05) — QUANDO chegar o evento SSE `pedido.atualizado`, o app DEVE invalidar também
  `/v1/meta/ativacoes`, para o cartão refletir a nova etapa em até 2 s. _(evento)_
- **RF21a** (HU02, HU05) — QUANDO chegar o evento SSE `meta.bm_sincronizada`, o app DEVE invalidar
  `/v1/meta/bms` e `/v1/meta/wabas`, com os números, para a tela aberta mostrar o resultado sem
  recarregar. _(evento)_
- **RF22** (HU05) — SE a ativação estiver `FALHOU`, ENTÃO o cartão DEVE exibir `Aviso` de tom
  erro com `erro.mensagem` e o texto "O número comprado continua seu; o pedido segue as
  regras de venda concluída." _(indesejado)_
- **RF23** (HU06) — ONDE a ativação estiver `CONCLUIDA` com `temPin` verdadeiro e a pessoa tiver
  `meta:gerenciar`, o cartão DEVE oferecer "Ver PIN"; QUANDO confirmado (`ConfirmacaoAcao`
  "O acesso ao PIN fica registrado na auditoria."), o app DEVE chamar
  `GET /v1/meta/ativacoes/{id}/pin` e mostrar o PIN e o `aviso` num `Modal` com
  `BotaoCopiar`, descartando o valor ao fechar. _(opcional/evento)_
- **RF24** (HU06) — SE a rota do PIN responder 404 `META_PIN_INDISPONIVEL`, ENTÃO o app DEVE
  exibir o `detail` no diálogo. _(indesejado)_

Acesso e navegação

- **RF25** (HU02) — As rotas `/integracoes/contas-meta`, `/integracoes/bms` e
  `/integracoes/bms/:idBm` e os itens de menu correspondentes DEVEM estar disponíveis para os
  perfis `ADMIN` e `OPERADOR`. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01 (segurança)** — Nenhum script da Meta é carregado: 0 elementos `script` com
  `connect.facebook.net` em qualquer tela.
- **RNF02 (segurança)** — A CSP do nginx não libera nenhuma origem da Meta (navegar para a
  página da Meta não depende da CSP).
- **RNF03 (segurança)** — PIN, código e `state` da Meta vivem só em memória: 0 ocorrências em
  `localStorage`, `sessionStorage`, URL (depois da leitura), console ou cache do TanStack Query
  depois de o diálogo fechar (consulta do PIN com `gcTime: 0` e remoção ao fechar).
- **RNF04 (tempo real)** — A etapa nova da ativação aparece no detalhe do pedido em até 2 s após
  o evento SSE, sem consulta periódica (`refetchInterval` = 0).
- **RNF05 (acessibilidade)** — WCAG 2.2 AA nas telas desta spec e no cartão da compra: selos com
  texto, `Interruptor` e `Selecao` com rótulo, `LinhaDoTempo` legível por leitor de tela (etapa
  e horário em texto), foco preso nos diálogos, alvo clicável ≥ 24 × 24 px.
- **RNF06 (qualidade)** — Cobertura ≥ 80% em `src/funcionalidades/integracoes-meta/` e em
  `src/funcionalidades/pedidos/componentes/ativacao-waba/`.

## Design técnico

### Rotas do app

| Caminho | Título | Perfis | Guardas | Componentes de `src/compartilhado/ui` |
|---|---|---|---|---|
| `/integracoes/contas-meta` | Contas Meta | ADMIN, OPERADOR | sessão, cadastro completo, perfil | `CabecalhoPagina`, `Botao`, `Aviso`, `Cartao`, `ListaChaveValor`, `SeloStatus`, `MenuAcoes`, `ConfirmacaoAcao`, `Modal`, `EstadoVazio`, `Esqueleto`, `exibirToast` |
| `/integracoes/bms` | Gestão de BMs | ADMIN, OPERADOR | idem | `CabecalhoPagina`, `BarraFiltros`, `SeletorDropdown`, `TabelaDados`, `SeloStatus`, `CartaoMetrica`, `EstadoVazio`, `Esqueleto` |
| `/integracoes/bms/:idBm` (nova) | Conta Meta | ADMIN, OPERADOR | idem | `CabecalhoPagina`, `Cartao`, `ListaChaveValor`, `SeloStatus`, `TabelaDados`, `Aviso`, `EstadoVazio`, `Esqueleto` |
| `/pedidos/novo` (da 003) | Comprar número | ADMIN, OPERADOR | da 003 | acrescenta `Cartao`, `Interruptor`, `Selecao`, `CampoFormulario`, `Entrada`, `Aviso` |
| `/pedidos/:idPedido` (da 003) | Detalhe do pedido | da 003 | da 003 | acrescenta `Cartao`, `LinhaDoTempo`, `SeloStatus`, `Aviso`, `ConfirmacaoAcao`, `Modal`, `CaixaCodigo`, `BotaoCopiar` |

As rotas da Meta não usam a guarda `exigirSegundoFator`: `meta:ler` não exige 2FA e o
Operador precisa ver as telas; só as ações de `meta:gerenciar` tratam a 2FA (RF02 e o
tratamento global de `ACESSO_SEGUNDO_FATOR_OBRIGATORIO` da spec 002).

### Estrutura de pastas

```
src/funcionalidades/integracoes-meta/
  rotas.tsx
  paginas/       pagina-contas-meta.tsx, pagina-bms.tsx, pagina-detalhe-bm.tsx
  componentes/   cartao-bm, botao-conectar-meta, tabela-wabas, tabela-numeros-waba
  hooks/         use-conexao-meta.ts (início, retorno da Meta e POST)
  dominio/       rotulos-meta.ts (status da BM, saúde, situação da conta, qualidade, status do número)
src/funcionalidades/pedidos/componentes/ativacao-waba/
  secao-ativacao-waba.tsx      (cartão da compra)
  cartao-acompanhamento-ativacao.tsx (cartão do detalhe)
  dialogo-pin.tsx
  rotulos-ativacao.ts          (etapas e status da ativação)
src/compartilhado/dominio/permissoes.ts (OPERADOR nas rotas da Meta)
src/app/tempo-real/use-eventos-tempo-real.ts (`/v1/meta/ativacoes` em `pedido.atualizado`)
```

Os rótulos da ativação ficam em `pedidos/componentes/ativacao-waba/` porque a fronteira do
ESLint proíbe `pedidos` importar de `integracoes-meta`; os rótulos de BM e WABA ficam em
`integracoes-meta/dominio/`. Os dois conjuntos não se repetem (enums diferentes).

### Fluxos

1. **Conectar ou reautorizar** (hook `use-conexao-meta`):
   1. O clique chama `POST /v1/meta/conexoes/inicio` e navega para a `url` (RF03, RF04).
   2. Na Meta, a pessoa marca as BMs e as contas do WhatsApp. A Meta volta para
      `/integracoes/contas-meta?code&state` ou `?error=access_denied`.
   3. A tela limpa a URL e envia o código (RF05); o resultado aparece nela (RF06, RF07).
   4. A reautorização é o mesmo fluxo: a API reconhece a BM e troca o token.
2. **Gestão de BMs**: `GET /v1/meta/bms` dá a lista; para cada BM, a consulta de
   `GET /v1/meta/bms/{id}` traz as WABAs (uma consulta por BM; a organização tem
   poucas BMs). As linhas da tabela são montadas no cliente e filtradas por `?bm=` e
   `?limite=` pela `useFiltrosUrl`.
3. **Compra**: a seção controla o `Interruptor` e os dois campos dentro do mesmo
   React Hook Form da 003 (campo `ativacaoWaba`); o resumo e a confirmação da 003 já mostram
   "Ativar na WABA: nome da WABA, nome de exibição".
4. **Acompanhamento**: a consulta `GET /v1/meta/ativacoes?pedidoId=` só é habilitada quando o
   pedido tem `ativacaoWaba` e a pessoa tem `meta:ler`; a `LinhaDoTempo` mostra as etapas na
   ordem da máquina de estados (abaixo), com horário das concluídas, a atual destacada e as
   futuras esmaecidas.
5. **PIN**: consulta habilitada só depois da confirmação, `gcTime: 0`, `retry: false`; ao fechar
   o `Modal`, a entrada é removida do cache.

### Contratos (API / dados)

Tipos, esquemas Zod e hooks vêm do Orval (`pnpm api:gerar`), nunca escritos à mão. Os nomes
de permissão com ponto da spec 007 da API (`meta.ler`, `meta.gerenciar`) valem com dois
pontos (`meta:ler`, `meta:gerenciar`), conforme a spec 003 da API.

**Rotas consumidas**

| Rota | Permissão (API) | Uso no app |
|---|---|---|
| `GET /v1/meta/configuracao` | sessão | `habilitado` |
| `POST /v1/meta/conexoes/inicio` | `meta:gerenciar` | início do login (201 `{ url }`) |
| `POST /v1/meta/conexoes` | `meta:gerenciar` | conectar e reautorizar (`{ codigo, estado }` → 201 `{ conexoes: [{ bm, wabas, reautorizada, contasLidas }], contasIgnoradas }`) |
| `GET /v1/meta/bms` | `meta:ler` | Contas Meta e Gestão de BMs |
| `GET /v1/meta/bms/{id}` | `meta:ler` | WABAs de cada BM, detalhe da BM |
| `POST /v1/meta/bms/{id}/sincronizar` | `meta:ler` | sincronizar (202 `{ sincronizacaoSolicitadaEm }`) |
| `DELETE /v1/meta/bms/{id}` | `meta:gerenciar` | desconectar (200 `{ desconectadaEm, aviso }`) |
| `GET /v1/meta/wabas?disponivelParaAtivacao=true` | `meta:ler` | WABAs da compra |
| `GET /v1/meta/wabas/{id}/numeros` | `meta:ler` | números da WABA no detalhe da BM |
| `GET /v1/meta/ativacoes?pedidoId=` | `meta:ler` | cartão do detalhe do pedido |
| `GET /v1/meta/ativacoes/{id}` | `meta:ler` | recarga do cartão (quando já se tem o id) |
| `GET /v1/meta/ativacoes/{id}/pin` | `meta:gerenciar` | Ver PIN (`{ pin, aviso }`) |
| `POST /v1/pedidos` (spec 006 da API) | `pedidos:criar` | `ativacaoWaba: { wabaId, nomeExibicao }` |
| `GET /v1/eventos` (SSE) | `organizacao:ler` | `pedido.atualizado` também invalida `/v1/meta/ativacoes`; `meta.bm_sincronizada` invalida BMs, WABAs e números |

Formas usadas (spec 007 da API): BM `{ id, metaBmId, nome, status, limiteMensagens,
maxNumeros, conectadaEm, ultimaSincronizacaoEm, erroSincronizacao }` (com `wabas` no
detalhe); WABA `{ id, metaWabaId, nome, saude, motivosSaude, situacaoConta, limiteMensagens,
disponivelParaAtivacao, motivoIndisponivel }`; número `{ id, metaNumeroId, numeroExibicao,
nomeVerificado, statusNome, nomeSolicitado, decisaoNome, motivoRecusaNome,
statusVerificacao, status, qualidade, plataforma, vazao, saude, limiteMensagens,
sincronizadoEm }`; ativação `{ id, pedidoId, wabaId, nomeExibicao, numeroTelefone, etapa,
status, temPin, erro: { codigo, mensagem } ou nulo, etapas: { numeroAdicionadoEm,
codigoSolicitadoEm, codigoRecebidoEm, codigoConfirmadoEm, registradoEm, falhouEm },
criadoEm, atualizadoEm }`.

**Rótulos (mapas únicos)**

| Enum | Valores e rótulos |
|---|---|
| Status da BM | `CONECTADA` "Conectada" (verde), `EXIGE_REAUTORIZACAO` "Exige reautorização" (âmbar) |
| Situação da conta (WABA) | `NORMAL` "Normal" (verde), `RESTRITA` "Restrita" (âmbar), `BANIMENTO_AGENDADO` "Banimento agendado" (vermelho), `BANIDA` "Banida" (vermelho) |
| Saúde | `AVAILABLE` "Disponível" (verde), `LIMITED` "Limitada" (âmbar), `BLOCKED` "Sem envio de mensagens" (vermelho); outro valor "Desconhecida" (neutro) |
| Qualidade do número | `GREEN` "Alta" (verde), `YELLOW` "Média" (âmbar), `RED` "Baixa" (vermelho), `UNKNOWN` ou outro "Desconhecida" (neutro) |
| Etapa da ativação | `AGUARDANDO_NUMERO` "Aguardando o número", `NUMERO_ADICIONADO` "Número adicionado na WABA", `CODIGO_SOLICITADO` "Código pedido à Meta", `CODIGO_RECEBIDO` "Código recebido", `CODIGO_CONFIRMADO` "Código confirmado", `REGISTRADO` "Número registrado", `FALHOU` "Falhou" |
| Status da ativação | `EM_ANDAMENTO` "Em andamento" (âmbar, pulsante), `CONCLUIDA` "Concluída" (verde), `FALHOU` "Falhou" (vermelho) |

Os valores de saúde, qualidade, status do número e limite vêm da Meta como texto; o mapa trata
qualquer valor fora da tabela como "Desconhecido" e mostra o valor bruto em dica, nunca como
sucesso (regra da spec 007 da API). Os limites (`limiteMensagens`) são exibidos com o texto
da API formatado (por exemplo, `TIER_1K` "1 mil conversas por dia"; outro valor, como veio).

**Erros tratados na tela** — `META_INTEGRACAO_DESATIVADA` (503), `META_CODIGO_INVALIDO`,
`META_CONEXAO_EXPIRADA`, `META_PERMISSAO_NAO_CONCEDIDA`, `META_NENHUMA_BM`, `META_BMS_DEMAIS`,
`META_BM_EXIGE_REAUTORIZACAO`, `META_WABA_INDISPONIVEL`,
`META_BM_LIMITE_NUMEROS`, `META_NOME_EXIBICAO_INVALIDO` (400), `META_BM_NAO_ENCONTRADA`,
`META_WABA_NAO_ENCONTRADA`, `META_ATIVACAO_NAO_ENCONTRADA` (404),
`META_BM_COM_ATIVACAO_EM_ANDAMENTO` (409), `META_PIN_INDISPONIVEL` (404), `META_INDISPONIVEL`
(503), `PEDIDO_ATIVACAO_WABA_INDISPONIVEL` (422), `ACESSO_SEGUNDO_FATOR_OBRIGATORIO` (403,
spec 002). Sempre com o `detail` e o `rastreio` da API.

**Notificações** — `meta.reautorizacao_necessaria`, `meta.ativacao_concluida` e
`meta.ativacao_falhou` chegam pela central de notificações da spec 003 do app; o mapa de
destino da notificação ganha: reautorização leva a `/integracoes/contas-meta`; ativação leva
a `/pedidos/:idPedido` do pedido da ativação.

### Integrações externas

- **Login do Facebook para Empresas** (página da Meta), com a URL montada pela API; nenhum dado
  do app da Meta nem segredo no app. O código devolvido é trocado por token só na API.
- Ambiente local e testes: integração desativada (`habilitado: false`); os testes simulam a
  volta da Meta pela URL, sem rede.
- Referência: guia da Meta em `../wabazsms-docs/guias/` citado pela spec 007 da API.

## Dependências

- Spec 001 do app (casca, catálogo, `cliente-http.ts`, SSE, `useFiltrosUrl`, nginx com CSP).
- Spec 002 do app (cliente Orval gerado, sessão real, tratamento de 2FA obrigatória).
- Spec 003 do app (formulário de compra com `ativacaoWaba`, detalhe do pedido, notificações).
- Specs 006 e 007 da API e o `openapi.json` exportado com elas.

## Decisões técnicas (ADRs)

### ADR-001 — Operador vê as telas da Meta (atende: RF25)
- **Contexto:** a tabela de rotas da spec 001 do app deixou `/integracoes/*` só para `ADMIN`;
  na API, `meta:ler` vale para Admin e Operador, e o Operador compra com ativação.
- **Decisão:** `permissoes.ts` e a tabela de rotas passam a liberar `ADMIN` e `OPERADOR` nas
  três rotas; as ações de `meta:gerenciar` (conectar, reautorizar, desconectar, ver PIN)
  aparecem só com essa permissão em `organizacaoAtiva.permissoes`.
- **Motivo:** o Operador precisa saber quais WABAs estão disponíveis e por quê. Manter só
  Admin (descartado) esconderia do Operador o motivo de uma WABA não aparecer na compra.
- **Consequências:** muda a spec 001 (tabela de rotas e o teste de visibilidade do menu).

### ADR-002 — SDK do Facebook carregado só no clique (atende: RF01, RF03, RNF01, RNF02)
- **Substituída pela ADR-011** (15/12/2026).
- **Contexto:** o Cadastro Incorporado exige o SDK; carregar script de terceiro em toda página
  aumenta superfície de ataque e rastreamento.
- **Decisão:** o hook insere o script só no clique de "Conectar conta Meta" ou "Reautorizar",
  com a integração habilitada, uma única vez por carregamento da página; a CSP libera só as
  origens da Meta citadas no RNF02.
- **Motivo:** quem não conecta BM nunca baixa o SDK. Carregar no `index.html` (descartado)
  expõe todas as telas ao script; pacote npm não oficial (descartado) não é suportado pela
  Meta.
- **Consequências:** o primeiro clique espera o download do SDK (`Botao` em carregamento).

### ADR-003 — Ouvinte de mensagem registrado antes de abrir a janela (atende: RF04, RF06, RF07)
- **Substituída pela ADR-011** (15/12/2026).
- **Contexto:** os identificadores da BM, WABA e número chegam por `postMessage` da janela da
  Meta, independentemente do retorno de `FB.login`, que traz só o código.
- **Decisão:** registrar o ouvinte antes de `FB.login`, aceitar só as duas origens da Meta e o
  tipo `WA_EMBEDDED_SIGNUP`, e chamar a API só com código e `FINISH`; remover o ouvinte em
  toda saída.
- **Motivo:** é o fluxo da documentação da Meta para o v4; validar origem e tipo impede que
  outra janela injete identificadores. Pedir os ids ao usuário (descartado) é o trabalho
  manual que a feature quer evitar.
- **Consequências:** se a Meta mudar o formato da mensagem, a conexão falha com toast claro e
  nenhuma chamada à API.

### ADR-004 — Gestão de BMs montada no cliente (atende: RF13)
- **Contexto:** não há rota que liste todas as WABAs com a BM e o limite juntos, exceto
  `GET /v1/meta/wabas` (sem nome da BM) e `GET /v1/meta/bms/{id}` (por BM).
- **Decisão:** listar as BMs e consultar o detalhe de cada uma em paralelo, montando a tabela
  e os filtros no cliente.
- **Motivo:** uma organização tem poucas BMs; usa só rotas existentes. Pedir rota agregada
  nova (descartado) atrasaria a tela sem ganho para o volume esperado.
- **Consequências:** N+1 consultas; registrado como lacuna caso o volume cresça.

### ADR-005 — Seção da compra e cartão do pedido dentro de `pedidos` (atende: RF16 a RF24)
- **Contexto:** a fronteira do ESLint proíbe `pedidos` importar `integracoes-meta`, e a 003
  reservou os espaços (ADR-004 da 003).
- **Decisão:** a seção da compra, o cartão de acompanhamento, o diálogo do PIN e os rótulos da
  ativação moram em `src/funcionalidades/pedidos/componentes/ativacao-waba/` e usam só os
  hooks gerados das rotas `/v1/meta/*`.
- **Motivo:** mantém a fronteira sem mover regra de Meta para `compartilhado`. Componente em
  `compartilhado` (descartado) misturaria domínio no catálogo.
- **Consequências:** a mesma consulta de WABAs é declarada nas duas funcionalidades pelo hook
  gerado (sem código repetido, só uso).

### ADR-006 — Cartão de ativação só para quem tem `meta:ler` (atende: RF20)
- **Contexto:** o Financeiro vê o detalhe do pedido, mas não tem `meta:ler`; a consulta das
  ativações responderia 403.
- **Decisão:** o cartão e a consulta só existem com `meta:ler` em `organizacaoAtiva.permissoes`;
  sem ela, o detalhe mostra só a linha "Ativar na WABA" com o nome de exibição de
  `pedido.ativacaoWaba`.
- **Motivo:** evita 403 previsível e respeita a permissão. Pedir à API que embuta a ativação no
  pedido (descartado) muda o contrato sem necessidade.
- **Consequências:** o Financeiro não vê a etapa da ativação.

### ADR-007 — Sincronizar com espera local de 60 s (atende: RF11)
- **Contexto:** a sincronização é assíncrona (202) e a API não publica evento de fim de
  sincronização.
- **Decisão:** depois do 202, desabilitar a ação por 60 s naquela BM e invalidar a BM quando o
  prazo acabar; o Admin pode recarregar a página para ver o resultado.
- **Motivo:** evita cliques repetidos e consulta periódica. Consulta periódica até mudar
  `ultimaSincronizacaoEm` (descartada) contraria a skill `consumo-api`.
- **Consequências:** o resultado podia aparecer só na invalidação de 60 s.
- **Atualização (15/12/2026):** a API passou a publicar `meta.bm_sincronizada` (RF21a), e o resultado
  aparece assim que a sincronização termina. A espera de 60 s do botão continua, porque é o intervalo
  mínimo da API.

### ADR-008 — PIN da ativação lido por mutação, sem cache (atende: RF22, RF23, RNF01)
- **Decisão:** "Ver PIN" abre uma confirmação e depois um `Modal` com o botão "Entendi". A leitura usa `useMutation` com a função gerada `verPinAtivacaoWaba`, `gcTime: 0` e `reset()` ao fechar.
- **Motivo:** o PIN não entra no cache de consultas, e o SSE que invalida `/v1/meta/ativacoes` não relê o PIN, o que geraria uma entrada nova de auditoria. Segue o mesmo padrão do segredo único (ADR-005 da spec 005).

### ADR-009 — Detalhes de tela da Meta definidos na execução (atende: RF01, RF02, RF13, RF14, RF15, RF17, RF19)
- **Decisão:**
  - o Admin sem 2FA vê "Conectar conta Meta" desabilitado, com o link para ativar a 2FA, porque sem 2FA a API não manda `meta:gerenciar`;
  - com a integração desativada, o app lê só a configuração e não chama as listagens, que responderiam `META_INTEGRACAO_DESATIVADA`;
  - na compra, uma recusa da ativação fecha a confirmação e mostra o `detail` no cartão da WABA, ou no campo "Nome de exibição" quando o código é `META_NOME_EXIBICAO_INVALIDO`; as outras recusas ficam no diálogo;
  - uma WABA que some da lista ao recarregar esvazia o campo e bloqueia "Comprar número";
  - no detalhe da BM, 400 e 404 mostram "Conta Meta não encontrada";
  - a Gestão de BMs tem a coluna "Números", com uma leitura por WABA;
  - valor fora do mapa aparece como "Desconhecida" em qualidade e saúde e como "Desconhecido" em status do número e do nome.
- **Motivo:** casos que a spec não definiu, resolvidos pelas regras da API e pelos padrões das specs 003 a 005.

### ADR-010 — Ajustes ao contrato real e aos critérios (atende: RF02, RF13, RF20, RF21)
- **Decisão:**
  - `AtivacaoWabaEtapa` não tem `FALHOU`: a falha vem de `status: FALHOU` com `etapas.falhouEm`, e a linha do tempo marca como falha a primeira etapa que não chegou;
  - `WabaMeta` não traz o nome da BM, então "WABA · BM" cruza com `GET /v1/meta/bms`;
  - a compra continua com `useState`, como a 003 deixou, e a seção entra pela prop `SecaoAtivacaoWaba`;
  - a linha do resumo da compra mostra só o nome de exibição;
  - o destino das notificações da Meta vem do `link` da API;
  - o critério integrado foi corrigido para seguir o RF02 (o Operador não vê o botão; o Admin vê desabilitado).
- **Motivo:** o contrato publicado vale sobre o texto da spec, e o critério contradizia o RF02.

### ADR-011 — Login da Meta em página inteira, sem SDK (atende: RF03 a RF08, RNF01, RNF02)
- **Contexto:** o Cadastro Incorporado exige um número e libera uma WABA por vez. O Login do
  Facebook para Empresas com token de usuário deixa marcar várias BMs e volta por URL.
- **Decisão:** a API monta a URL; o app navega para ela e a própria tela Contas Meta recebe a
  volta, limpa a URL e envia `code` e `state`. O SDK, o ouvinte e as origens da Meta na CSP saem.
- **Motivo:** é o fluxo documentado para token de usuário e tira script de terceiro do app.
  Descartado: janela do SDK (precisa do script e o bloqueador de anúncios a impede) e rota só
  para o retorno (mais uma tela para o mesmo resultado).
- **Consequências:** `<app>/integracoes/contas-meta` precisa estar nas URIs de redirecionamento
  do app da Meta; sair para a Meta descarrega o app.

### ADR-012 — Saúde `BLOCKED` é "Sem envio de mensagens", com o motivo da Meta (atende: RF14a, RF15, RF17a)
- **Contexto:** "Bloqueada" parecia banimento. O valor diz só que a conta não envia mensagens agora
  (ADR-022 da spec 007 da API).
- **Decisão:** trocar o rótulo, mostrar os motivos no detalhe da BM e na compra e deixar comprar.
- **Motivo:** o cliente vê o que resolver. Descartado: traduzir os textos da Meta por código (a
  lista completa de códigos não é pública).
- **Consequências:** o motivo aparece no idioma em que a Meta responder, em geral inglês.

### ADR-013 — Criar WABA é na Meta, por link com passos (atende: RF14b, RF14c)
- **Contexto:** o cliente conecta a BM e só depois decide sobre WABA e número. A Meta não documenta
  criação de WABA por API, e o Embedded Signup termina sempre com um número verificado.
- **Decisão:** link para
  `https://business.facebook.com/latest/settings/whatsapp_account?business_id=<metaBmId>`, com os
  passos. Na etapa do telefone, a orientação é usar só um nome de exibição: a Meta dá um número
  +1 555. A conta criada entra pela sincronização (RF07a da spec 007 da API). "Contas Meta" orienta a
  permitir todas as contas atuais e futuras, para as novas não exigirem outro login.
- **Motivo:** o caminho no menu é
  [documentado pela Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/whatsapp-business-accounts).
  O endereço direto e a opção sem número vêm de guias de parceiros, não da Meta:
  [InnoPaaS](https://docs.innopaas.com/documentation/documentation-en/whatsapp-product/create-a-bm-and-waba),
  [Make](https://apps.make.com/whatsapp-business-cloud) e
  [Dotdigital](https://marketing.help.dotdigital.com/en/articles/9929129-create-a-new-whatsapp-account).
  Descartados: abrir o Embedded Signup (o cliente volta a um fluxo que começa pelo número) e a
  [criação iniciada pelo parceiro](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/partner-initiated-waba-creation/)
  (descrita só para Solution Partner, e o app é Tech Provider).
- **Consequências:** o cliente sai do app para criar a conta. A Meta pode não oferecer o número
  +1 555 a toda empresa, e não está documentado se ele conta no limite de 2 números de um portfólio
  novo. Se o endereço direto mudar, o passo 1 traz o caminho no menu. Não confirmado com a Meta real.

## Riscos e trade-offs

- Integração nunca testada com o app real da Meta no ambiente local → comportamento com a Meta
  real fica "não medido"; o teste cobre o contrato com a volta simulada.
- Valores de texto da Meta que mudam → mapas com "Desconhecido" e valor bruto em dica.

### Lacunas do contrato da API

1. Spec 007 da API usa `meta.ler` e `meta.gerenciar` (com ponto); o app usa `meta:ler` e
   `meta:gerenciar` da spec 003 da API.
2. Não há rota agregada de WABAs com BM e limite para a Gestão de BMs (ADR-004).
3. Resolvida: a API publica `meta.bm_sincronizada` no fim da sincronização (RF21a).
4. Sem contrato: "Solicitar aumento" de limite, "Uso nas últimas 24h" e o Gerador de Links do
   protótipo.
5. O pedido não traz o id da ativação; o app busca por `GET /v1/meta/ativacoes?pedidoId=`.

## Critérios de aceitação

- [x] (RF01, RNF01) Com `habilitado: false`, a tela DEVE exibir "A integração com a Meta não está configurada neste ambiente.", o botão DEVE estar desabilitado e nenhum `script` com `connect.facebook.net` DEVE existir no documento. _(Vitest com MSW)_
- [x] (RF02) Para Operador, "Conectar conta Meta" NÃO DEVE aparecer; para Admin com `exigeSegundoFator: true`, DEVE estar desabilitado com o link para `/conta/seguranca?obrigatoria=1&voltar=%2Fintegracoes%2Fcontas-meta`. _(Vitest)_
- [x] (RF03) QUANDO o Admin clicar em "Conectar conta Meta", o app DEVE chamar `POST /v1/meta/conexoes/inicio` e navegar para a `url`. _(Vitest com MSW)_
- [x] (RF04) Com `url` de outro site ou sem `https`, o app NÃO DEVE navegar e DEVE exibir o toast de erro. _(Vitest)_
- [x] (RF05, RF08, RNF03) Com `?code&state`, o app DEVE chamar `POST /v1/meta/conexoes` uma única vez, e a URL, o armazenamento e o cache NÃO DEVEM conter o código nem o `state`. _(Vitest com MSW)_
- [x] (RF06) Com duas BMs e uma conta ignorada na resposta, DEVEM aparecer "2 contas Meta conectadas." e o aviso da conta ignorada. _(Vitest com MSW)_
- [x] (RF07) Com `?error=access_denied`, nenhuma chamada de conexão DEVE ocorrer e o toast DEVE aparecer; SE a API responder `META_CONEXAO_EXPIRADA`, o `detail` DEVE aparecer num `Aviso` com o rastreio. _(Vitest com MSW)_
- [x] (RF09) Sem BMs, a tela DEVE exibir "Nenhuma conta conectada"; com BMs, cada cartão DEVE mostrar nome, status em texto e última sincronização. _(Vitest com MSW)_
- [x] (RF10) Uma BM `EXIGE_REAUTORIZACAO` DEVE exibir o aviso de reautorização e, para Admin, a ação "Reautorizar". _(Vitest)_
- [x] (RF11) QUANDO "Sincronizar" for usado, o app DEVE chamar `POST /v1/meta/bms/{id}/sincronizar` e a ação DEVE ficar desabilitada por 60 s. _(Vitest com relógio falso)_
- [x] (RF12) QUANDO "Desconectar" for confirmado, o app DEVE chamar `DELETE /v1/meta/bms/{id}` e exibir o `aviso` da resposta; SE responder 409 `META_BM_COM_ATIVACAO_EM_ANDAMENTO`, o `detail` DEVE aparecer no diálogo. _(Vitest com MSW)_
- [x] (RF13) Com duas BMs e três WABAs, a Gestão de BMs DEVE exibir três linhas e `?bm=` DEVE filtrar para as WABAs daquela BM. _(Vitest com MSW)_
- [x] (RF14) O detalhe da BM DEVE listar os números de cada WABA; SE a BM não existir, DEVE exibir "Conta Meta não encontrada". _(Vitest com MSW)_
- [x] (RF14a) Uma WABA `BLOCKED` DEVE mostrar "Sem envio de mensagens" e a descrição e a solução da Meta; sem motivos, a orientação do Gerenciador do WhatsApp. _(Vitest com MSW)_
- [x] (RF14b) Uma BM sem WABA DEVE mostrar o link "Criar conta na Meta", os passos e "Sincronizar"; a volta do login com BM sem WABA DEVE avisar o nome dela. _(Vitest com MSW)_
- [x] (RF14c) Uma BM com WABA DEVE oferecer "Adicionar WABA" no cartão e no detalhe; "Sincronizar" na janela DEVE fechá-la e manter a espera de 60 s na tela. _(Vitest com MSW)_
- [x] (RF17a) QUANDO uma WABA `BLOCKED` for escolhida na compra, o aviso DEVE aparecer e a compra DEVE ser enviada com ela. _(Vitest com MSW)_
- [x] (RF15) Qualidade `GREEN` DEVE aparecer como "Alta" e um valor fora do mapa como "Desconhecida". _(Vitest)_
- [x] (RF16) Para Financeiro ou com `habilitado: false`, o cartão "Ativar numa WABA" NÃO DEVE aparecer em `/pedidos/novo`. _(Vitest)_
- [x] (RF17) QUANDO o `Interruptor` for ligado sem WABA disponível, DEVE aparecer "Nenhuma WABA disponível para ativação." com o link "Ver contas Meta". _(Vitest com MSW)_
- [x] (RF18) Com o `Interruptor` ligado, WABA escolhida e nome "Loja Exemplo", o corpo de `POST /v1/pedidos` DEVE conter `ativacaoWaba: { wabaId, nomeExibicao: "Loja Exemplo" }`; desligado, o corpo NÃO DEVE conter `ativacaoWaba`. _(Vitest com MSW)_
- [x] (RF19) SE a criação responder 422 `META_WABA_INDISPONIVEL`, o `detail` DEVE aparecer no cartão da WABA e a lista de WABAs DEVE ser recarregada. _(Vitest com MSW)_
- [x] (RF20) No detalhe de um pedido com ativação em `CODIGO_SOLICITADO`, a `LinhaDoTempo` DEVE mostrar "Número adicionado na WABA" e "Código pedido à Meta" com horário e "Código recebido" como próxima etapa. _(Vitest com MSW)_
- [x] (RF21, RNF04) QUANDO o SSE entregar `pedido.atualizado`, a consulta de `/v1/meta/ativacoes` DEVE ser invalidada e o cartão DEVE mostrar a nova etapa em até 2 s. _(Vitest com relógio falso)_
- [x] (RF21a) QUANDO o SSE entregar `meta.bm_sincronizada`, as consultas de BMs, WABAs e números DEVEM ser invalidadas, e as de ativações e configuração NÃO DEVEM. _(Vitest)_
- [x] (RF22) Com a ativação `FALHOU`, o cartão DEVE exibir `erro.mensagem` e "O número comprado continua seu; o pedido segue as regras de venda concluída.". _(Vitest)_
- [x] (RF23, RNF03) QUANDO o Admin confirmar "Ver PIN", o app DEVE chamar `GET /v1/meta/ativacoes/{id}/pin`, mostrar o PIN com `BotaoCopiar` e, ao fechar, o PIN NÃO DEVE existir no documento nem no cache. _(Vitest com MSW)_
- [x] (RF24) SE a rota do PIN responder 404 `META_PIN_INDISPONIVEL`, o `detail` DEVE aparecer no diálogo. _(Vitest com MSW)_
- [x] (RF25) O menu DEVE exibir "Contas Meta" e "Gestão de BMs" para `ADMIN` e `OPERADOR` e não para `FINANCEIRO`. _(Vitest, `permissoes.spec.ts`)_
- [x] (RF01, RF02, RF25) Com a API local em modo de integração desativada, um Operador DEVE abrir `/integracoes/contas-meta` e ver o aviso sem o botão (RF02), e um Admin DEVE ver o aviso e o botão desabilitado (ver ADR-010). _(Playwright integrado, `e2e/integrado/meta-desativada.spec.ts`, curto)_
- [x] (RNF02) `docker/default.conf.template` NÃO DEVE conter origem da Meta. _(Vitest, `csp.spec.ts`)_
- [x] (RNF06) `pnpm check` DEVE passar com cobertura ≥ 80%.

## Plano de implementação

1. `permissoes.ts`, tabela de rotas e menu: `OPERADOR` nas rotas da Meta, rota nova do detalhe da
   BM; ajustar o teste da 001.
2. Mapas de rótulos da Meta (`integracoes-meta/dominio`) e da ativação (`ativacao-waba`); testes.
3. Hook `use-conexao-meta` com a volta da Meta simulada pela URL nos testes.
4. Tela Contas Meta: configuração, botão, cartões de BM, sincronizar, desconectar; testes.
5. Tela Gestão de BMs: montagem das linhas, filtros na URL; testes.
6. Detalhe da BM com tabelas de números; testes.
7. Seção "Ativar numa WABA" na compra e tratamento dos erros de criação; testes.
8. Cartão "Ativação na WABA" no detalhe do pedido, entrada do mapa SSE e destino das
   notificações da Meta; testes.
9. Diálogo do PIN; testes do descarte.
10. E2e integrado curto (integração desativada), `pnpm check` e conferência visual contra o
    protótipo (Contas Meta e Gestão de BMs).

## Skills relacionadas

- `.agents/skills/arquitetura/` — funcionalidade `integracoes-meta`, fronteira com `pedidos`.
- `.agents/skills/seguranca/` — redirecionamento externo, CSP, PIN mostrado uma vez.
- `.agents/skills/componentes-design/` — `TabelaDados`, `LinhaDoTempo`, `SeloStatus`,
  `Interruptor`, acessibilidade.
- `.agents/skills/formularios-erros/` — seção da compra no mesmo formulário, erros da API.
- `.agents/skills/consumo-api/` — hooks gerados, SSE, sem consulta periódica.
- `.agents/skills/tecnologias/docker/` — CSP do nginx.
- `.agents/skills/tecnologias/tanstack-query/`, `tecnologias/vitest/`,
  `tecnologias/playwright/` — consultas, testes e e2e integrado.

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
