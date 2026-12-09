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
| Atualizada em | 2026-12-08 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Permitir que a organização conecte as suas contas da Meta (Business Manager e WABAs) pelo
Cadastro Incorporado, acompanhe limites, qualidade e saúde das BMs e, ao comprar um número,
peça que ele seja ativado direto numa WABA, vendo cada etapa da ativação no detalhe do
pedido (RF-META-01 a RF-META-06, HU07 do PRD).

## Contexto

A spec 001 do app reservou as rotas `/integracoes/contas-meta` e `/integracoes/bms` com
`PaginaEmConstrucao`, só para `ADMIN`. A spec 003 do app deixou no formulário de compra
(`/pedidos/novo`) o campo opcional `ativacaoWaba` no esquema, a linha "Ativar na WABA" no
resumo e na confirmação, e o espaço da seção de WABA entre "Nível" e "Resumo da compra"; no
detalhe do pedido (`/pedidos/:idPedido`), o espaço do cartão de ativação (ADR-004 da 003).

Na API, a spec 007 conecta a BM trocando o código do Cadastro Incorporado (Embedded Signup
v4) por token, sincroniza BMs, WABAs e números, executa a ativação do número do pedido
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

- Leitura da configuração da Meta e estado desativado (botão desabilitado, aviso, SDK não
  carregado).
- `/integracoes/contas-meta`: conectar BM pelo Cadastro Incorporado (SDK do Facebook
  carregado só ao clicar), listar BMs, reautorizar, sincronizar e desconectar.
- `/integracoes/bms`: visão consolidada das BMs e WABAs com limite, saúde, situação e
  quantidade de números, com filtros.
- `/integracoes/bms/:idBm`: detalhe somente leitura da BM com WABAs e números (limite,
  qualidade, status, nome verificado, saúde, situação da conta).
- Compra com ativação na WABA: seção "Ativar numa WABA" em `/pedidos/novo` (WABA disponível
  e nome de exibição), em `src/funcionalidades/pedidos/componentes/ativacao-waba/`.
- Acompanhamento da ativação no detalhe do pedido: etapas, erro, e "Ver PIN" para Admin.
- Mudanças transversais: tabela de rotas e `permissoes.ts` (Operador vê as telas da Meta),
  mapa SSE, CSP do nginx para o SDK do Facebook, mapas de rótulos da Meta.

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
| Meta (SDK do Facebook, Cadastro Incorporado) | Janela da Meta em que o Admin escolhe BM, WABA e número; devolve o código. |
| API `wabazsms-api` | Spec 007 (Meta) e spec 006 (pedido com `ativacaoWaba`). |

## Requisitos Funcionais (EARS)

Configuração e conexão

- **RF01** (HU01) — QUANDO a tela Contas Meta abrir, o app DEVE ler `GET /v1/meta/configuracao`
  e, SE `habilitado` for falso, ENTÃO DEVE exibir o `Aviso` "A integração com a Meta não está
  configurada neste ambiente.", manter "Conectar conta Meta" desabilitado e não inserir o
  script do SDK do Facebook. _(evento/indesejado)_
- **RF02** (HU01) — O botão "Conectar conta Meta" DEVE aparecer só para quem tem `meta:gerenciar`
  em `organizacaoAtiva.permissoes`; ENQUANTO `organizacaoAtiva.exigeSegundoFator` for `true`,
  ele DEVE ficar desabilitado com o `Aviso` "Ative a verificação em duas etapas para conectar
  contas da Meta." e o link "Ativar verificação em duas etapas" para
  `/conta/seguranca?obrigatoria=1&voltar=%2Fintegracoes%2Fcontas-meta`. _(ubíquo/estado)_
- **RF03** (HU01) — QUANDO o Admin clicar em "Conectar conta Meta" com a integração habilitada,
  o app DEVE carregar o SDK de `https://connect.facebook.net/pt_BR/sdk.js` uma única vez,
  inicializá-lo com `appId` e `graphVersao` da configuração e, antes de abrir a janela,
  registrar o ouvinte de mensagens do Cadastro Incorporado. _(evento)_
- **RF04** (HU01) — O ouvinte DEVE aceitar só mensagens com origem `https://www.facebook.com` ou
  `https://web.facebook.com` cujo dado, lido como JSON, tenha `type` igual a
  `WA_EMBEDDED_SIGNUP`, e DEVE ignorar todas as demais; com `event` igual a `FINISH`, DEVE
  guardar em memória `business_id`, `waba_id` e `phone_number_id`; com `CANCEL` ou `ERROR`,
  DEVE descartar o que tiver guardado. _(ubíquo)_
- **RF05** (HU01) — O app DEVE abrir a janela com `FB.login` usando `config_id` da configuração,
  `response_type` igual a `code`, `override_default_response_type` verdadeiro e
  `extras` com a versão do Cadastro Incorporado de `embeddedSignupVersao`. _(ubíquo)_
- **RF06** (HU01) — QUANDO `FB.login` devolver um código e o ouvinte tiver recebido `FINISH`, o
  app DEVE chamar `POST /v1/meta/conexoes` com `{ codigo, metaBmId, metaWabaId,
  metaNumeroTelefoneId? }`, exibir o toast "Conta Meta conectada." e invalidar
  `/v1/meta/bms` e `/v1/meta/wabas`. _(evento)_
- **RF07** (HU01) — SE a janela for fechada sem código, ou o código chegar sem `FINISH`, ENTÃO
  o app DEVE exibir o toast "Conexão com a Meta não concluída. Tente de novo." sem chamar a
  API; SE a API responder `META_CODIGO_INVALIDO`, `META_WABA_SEM_ACESSO`,
  `META_INTEGRACAO_DESATIVADA` ou `META_INDISPONIVEL`, ENTÃO DEVE exibir o `detail` num `Aviso`
  da tela, com o código de rastreio. _(indesejado)_
- **RF08** (HU01) — O app NÃO DEVE gravar o código, os identificadores da Meta ou a resposta do
  SDK em armazenamento do navegador, na URL ou no console. _(ubíquo)_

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

- **RNF01 (segurança)** — O script do SDK do Facebook é inserido no documento só depois do
  clique em "Conectar conta Meta" ou "Reautorizar" com `habilitado` verdadeiro: 0 elementos
  `script` com `connect.facebook.net` em qualquer outra situação (conferido em teste).
- **RNF02 (segurança)** — A CSP do nginx libera só o necessário: `script-src` acrescenta
  `https://connect.facebook.net`; `frame-src` acrescenta `https://www.facebook.com` e
  `https://web.facebook.com`; `connect-src` acrescenta `https://*.facebook.com`. Nenhuma outra
  origem nova.
- **RNF03 (segurança)** — PIN, código da Meta e identificadores do `FINISH` vivem só em memória:
  0 ocorrências em `localStorage`, `sessionStorage`, URL, console ou cache do TanStack Query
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
  hooks/         use-cadastro-incorporado.ts (carrega o SDK, ouvinte, FB.login, POST)
  dominio/       rotulos-meta.ts (status da BM, saúde, situação da conta, qualidade, status do número)
src/funcionalidades/pedidos/componentes/ativacao-waba/
  secao-ativacao-waba.tsx      (cartão da compra)
  cartao-acompanhamento-ativacao.tsx (cartão do detalhe)
  dialogo-pin.tsx
  rotulos-ativacao.ts          (etapas e status da ativação)
src/compartilhado/dominio/permissoes.ts (OPERADOR nas rotas da Meta)
src/app/tempo-real/use-eventos-tempo-real.ts (`/v1/meta/ativacoes` em `pedido.atualizado`)
docker/default.conf.template   (CSP)
```

Os rótulos da ativação ficam em `pedidos/componentes/ativacao-waba/` porque a fronteira do
ESLint proíbe `pedidos` importar de `integracoes-meta`; os rótulos de BM e WABA ficam em
`integracoes-meta/dominio/`. Os dois conjuntos não se repetem (enums diferentes).

### Fluxos

1. **Conectar ou reautorizar** (hook `use-cadastro-incorporado`):
   1. Lê a configuração (consulta já em cache pela tela).
   2. Se `window.FB` não existe, insere o script do SDK uma vez e espera `fbAsyncInit`; chama
      `FB.init` com `appId`, `version` igual a `graphVersao`, `xfbml` falso, `cookie` falso.
   3. Registra o ouvinte de `message` (RF04) e chama `FB.login` (RF05).
   4. No retorno, com `authResponse.code` e o `FINISH` guardado, chama
      `POST /v1/meta/conexoes`; remove o ouvinte em qualquer saída (sucesso, cancelamento,
      erro, desmontagem).
   5. A reautorização é o mesmo fluxo: a API reconhece a BM pelo `metaBmId` e troca o token.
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
| `GET /v1/meta/configuracao` | sessão | habilitado, `appId`, `configId`, `graphVersao`, `embeddedSignupVersao` |
| `POST /v1/meta/conexoes` | `meta:gerenciar` | conectar e reautorizar (`{ codigo, metaBmId, metaWabaId, metaNumeroTelefoneId? }` → 201 `{ bm, waba }`) |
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
| `GET /v1/eventos` (SSE) | `organizacao:ler` | `pedido.atualizado` também invalida `/v1/meta/ativacoes` |

Formas usadas (spec 007 da API): BM `{ id, metaBmId, nome, status, limiteMensagens,
maxNumeros, conectadaEm, ultimaSincronizacaoEm, erroSincronizacao }` (com `wabas` no
detalhe); WABA `{ id, metaWabaId, nome, saude, situacaoConta, limiteMensagens,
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
| Saúde | `AVAILABLE` "Disponível" (verde), `LIMITED` "Limitada" (âmbar), `BLOCKED` "Bloqueada" (vermelho); outro valor "Desconhecida" (neutro) |
| Qualidade do número | `GREEN` "Alta" (verde), `YELLOW` "Média" (âmbar), `RED` "Baixa" (vermelho), `UNKNOWN` ou outro "Desconhecida" (neutro) |
| Etapa da ativação | `AGUARDANDO_NUMERO` "Aguardando o número", `NUMERO_ADICIONADO` "Número adicionado na WABA", `CODIGO_SOLICITADO` "Código pedido à Meta", `CODIGO_RECEBIDO` "Código recebido", `CODIGO_CONFIRMADO` "Código confirmado", `REGISTRADO` "Número registrado", `FALHOU` "Falhou" |
| Status da ativação | `EM_ANDAMENTO` "Em andamento" (âmbar, pulsante), `CONCLUIDA` "Concluída" (verde), `FALHOU` "Falhou" (vermelho) |

Os valores de saúde, qualidade, status do número e limite vêm da Meta como texto; o mapa trata
qualquer valor fora da tabela como "Desconhecido" e mostra o valor bruto em dica, nunca como
sucesso (regra da spec 007 da API). Os limites (`limiteMensagens`) são exibidos com o texto
da API formatado (por exemplo, `TIER_1K` "1 mil conversas por dia"; outro valor, como veio).

**Erros tratados na tela** — `META_INTEGRACAO_DESATIVADA` (503), `META_CODIGO_INVALIDO`,
`META_WABA_SEM_ACESSO`, `META_BM_EXIGE_REAUTORIZACAO`, `META_WABA_INDISPONIVEL`,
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

- **SDK do Facebook para JavaScript** (`https://connect.facebook.net/pt_BR/sdk.js`) e a janela do
  Cadastro Incorporado v4 da Meta. Dados públicos vindos da API: `appId`, `configId`,
  `graphVersao`, `embeddedSignupVersao`; nenhum segredo no app. O código devolvido vale 5
  minutos e é trocado por token só na API.
- Ambiente local e testes: integração desativada (`habilitado: false`); os testes usam um
  `FB` falso e `MessageEvent` simulados, sem rede.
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
- **Consequências:** o resultado pode aparecer só na invalidação de 60 s; lacuna registrada
  (evento SSE de sincronização).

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

## Riscos e trade-offs

- Mudança no formato da mensagem do Cadastro Incorporado → ouvinte isolado no hook, teste com
  mensagens válidas e inválidas, toast claro (ADR-003).
- Bloqueador de anúncios ou rastreio impede o SDK → erro de carregamento vira `Aviso` "Não foi
  possível abrir a janela da Meta. Libere connect.facebook.net no navegador e tente de novo.".
- Integração nunca testada com o app real da Meta no ambiente local → comportamento com a Meta
  real fica "não medido"; o teste cobre o contrato com `FB` falso.
- Valores de texto da Meta que mudam → mapas com "Desconhecido" e valor bruto em dica.

### Lacunas do contrato da API

1. Spec 007 da API usa `meta.ler` e `meta.gerenciar` (com ponto); o app usa `meta:ler` e
   `meta:gerenciar` da spec 003 da API.
2. Não há rota agregada de WABAs com BM e limite para a Gestão de BMs (ADR-004).
3. Não há evento SSE de fim de sincronização da BM (ADR-007).
4. Sem contrato: "Solicitar aumento" de limite, "Uso nas últimas 24h" e o Gerador de Links do
   protótipo.
5. O pedido não traz o id da ativação; o app busca por `GET /v1/meta/ativacoes?pedidoId=`.

## Critérios de aceitação

- [x] (RF01, RNF01) Com `habilitado: false`, a tela DEVE exibir "A integração com a Meta não está configurada neste ambiente.", o botão DEVE estar desabilitado e nenhum `script` com `connect.facebook.net` DEVE existir no documento. _(Vitest com MSW)_
- [x] (RF02) Para Operador, "Conectar conta Meta" NÃO DEVE aparecer; para Admin com `exigeSegundoFator: true`, DEVE estar desabilitado com o link para `/conta/seguranca?obrigatoria=1&voltar=%2Fintegracoes%2Fcontas-meta`. _(Vitest)_
- [x] (RF03) QUANDO o Admin clicar duas vezes em "Conectar conta Meta", o script do SDK DEVE ser inserido uma única vez e `FB.init` DEVE receber o `appId` da configuração. _(Vitest com `FB` falso)_
- [x] (RF04) Uma mensagem de origem `https://evil.example` com `type: WA_EMBEDDED_SIGNUP` DEVE ser ignorada; uma de `https://www.facebook.com` com `event: FINISH` DEVE guardar os três ids. _(Vitest com `MessageEvent`)_
- [x] (RF05) `FB.login` DEVE ser chamado com `config_id`, `response_type: "code"`, `override_default_response_type: true` e `extras` com a versão da configuração. _(Vitest)_
- [x] (RF06) Com `FINISH` e código, o app DEVE chamar `POST /v1/meta/conexoes` com `codigo`, `metaBmId`, `metaWabaId` e `metaNumeroTelefoneId`, exibir "Conta Meta conectada." e recarregar a lista. _(Vitest com MSW)_
- [x] (RF07) Com `CANCEL` ou janela fechada sem código, nenhuma chamada à API DEVE ocorrer e o toast "Conexão com a Meta não concluída. Tente de novo." DEVE aparecer; SE a API responder `META_CODIGO_INVALIDO`, o `detail` DEVE aparecer num `Aviso` com o rastreio. _(Vitest com MSW)_
- [x] (RF08, RNF03) Depois de uma conexão, `localStorage`, `sessionStorage` e a URL NÃO DEVEM conter o código nem os ids da Meta. _(Vitest)_
- [x] (RF09) Sem BMs, a tela DEVE exibir "Nenhuma conta conectada"; com BMs, cada cartão DEVE mostrar nome, status em texto e última sincronização. _(Vitest com MSW)_
- [x] (RF10) Uma BM `EXIGE_REAUTORIZACAO` DEVE exibir o aviso de reautorização e, para Admin, a ação "Reautorizar". _(Vitest)_
- [x] (RF11) QUANDO "Sincronizar" for usado, o app DEVE chamar `POST /v1/meta/bms/{id}/sincronizar` e a ação DEVE ficar desabilitada por 60 s. _(Vitest com relógio falso)_
- [x] (RF12) QUANDO "Desconectar" for confirmado, o app DEVE chamar `DELETE /v1/meta/bms/{id}` e exibir o `aviso` da resposta; SE responder 409 `META_BM_COM_ATIVACAO_EM_ANDAMENTO`, o `detail` DEVE aparecer no diálogo. _(Vitest com MSW)_
- [x] (RF13) Com duas BMs e três WABAs, a Gestão de BMs DEVE exibir três linhas e `?bm=` DEVE filtrar para as WABAs daquela BM. _(Vitest com MSW)_
- [x] (RF14) O detalhe da BM DEVE listar os números de cada WABA; SE a BM não existir, DEVE exibir "Conta Meta não encontrada". _(Vitest com MSW)_
- [x] (RF15) Qualidade `GREEN` DEVE aparecer como "Alta" e um valor fora do mapa como "Desconhecida". _(Vitest)_
- [x] (RF16) Para Financeiro ou com `habilitado: false`, o cartão "Ativar numa WABA" NÃO DEVE aparecer em `/pedidos/novo`. _(Vitest)_
- [x] (RF17) QUANDO o `Interruptor` for ligado sem WABA disponível, DEVE aparecer "Nenhuma WABA disponível para ativação." com o link "Ver contas Meta". _(Vitest com MSW)_
- [x] (RF18) Com o `Interruptor` ligado, WABA escolhida e nome "Loja Exemplo", o corpo de `POST /v1/pedidos` DEVE conter `ativacaoWaba: { wabaId, nomeExibicao: "Loja Exemplo" }`; desligado, o corpo NÃO DEVE conter `ativacaoWaba`. _(Vitest com MSW)_
- [x] (RF19) SE a criação responder 422 `META_WABA_INDISPONIVEL`, o `detail` DEVE aparecer no cartão da WABA e a lista de WABAs DEVE ser recarregada. _(Vitest com MSW)_
- [x] (RF20) No detalhe de um pedido com ativação em `CODIGO_SOLICITADO`, a `LinhaDoTempo` DEVE mostrar "Número adicionado na WABA" e "Código pedido à Meta" com horário e "Código recebido" como próxima etapa. _(Vitest com MSW)_
- [x] (RF21, RNF04) QUANDO o SSE entregar `pedido.atualizado`, a consulta de `/v1/meta/ativacoes` DEVE ser invalidada e o cartão DEVE mostrar a nova etapa em até 2 s. _(Vitest com relógio falso)_
- [x] (RF22) Com a ativação `FALHOU`, o cartão DEVE exibir `erro.mensagem` e "O número comprado continua seu; o pedido segue as regras de venda concluída.". _(Vitest)_
- [x] (RF23, RNF03) QUANDO o Admin confirmar "Ver PIN", o app DEVE chamar `GET /v1/meta/ativacoes/{id}/pin`, mostrar o PIN com `BotaoCopiar` e, ao fechar, o PIN NÃO DEVE existir no documento nem no cache. _(Vitest com MSW)_
- [x] (RF24) SE a rota do PIN responder 404 `META_PIN_INDISPONIVEL`, o `detail` DEVE aparecer no diálogo. _(Vitest com MSW)_
- [x] (RF25) O menu DEVE exibir "Contas Meta" e "Gestão de BMs" para `ADMIN` e `OPERADOR` e não para `FINANCEIRO`. _(Vitest, `permissoes.spec.ts`)_
- [x] (RF01, RF02, RF25) Com a API local em modo de integração desativada, um Operador DEVE abrir `/integracoes/contas-meta` e ver o aviso sem o botão (RF02), e um Admin DEVE ver o aviso e o botão desabilitado (ver ADR-010). _(Playwright integrado, `e2e/integrado/meta-desativada.spec.ts`, curto)_
- [x] (RNF02) `docker/default.conf.template` DEVE conter as origens da Meta do RNF02 e nenhuma outra nova. _(revisão do diff e teste de cabeçalho do contêiner da 001)_
- [x] (RNF06) `pnpm check` DEVE passar com cobertura ≥ 80%.

## Plano de implementação

1. `permissoes.ts`, tabela de rotas e menu: `OPERADOR` nas rotas da Meta, rota nova do detalhe da
   BM; ajustar o teste da 001.
2. Mapas de rótulos da Meta (`integracoes-meta/dominio`) e da ativação (`ativacao-waba`); testes.
3. Hook `use-cadastro-incorporado` com `FB` falso e `MessageEvent` nos testes; CSP no
   `default.conf.template`.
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
- `.agents/skills/seguranca/` — script de terceiro, CSP, origem de `postMessage`, PIN mostrado
  uma vez.
- `.agents/skills/componentes-design/` — `TabelaDados`, `LinhaDoTempo`, `SeloStatus`,
  `Interruptor`, acessibilidade.
- `.agents/skills/formularios-erros/` — seção da compra no mesmo formulário, erros da API.
- `.agents/skills/consumo-api/` — hooks gerados, SSE, sem consulta periódica.
- `.agents/skills/tecnologias/docker/` — CSP do nginx.
- `.agents/skills/tecnologias/tanstack-query/`, `tecnologias/vitest/`,
  `tecnologias/playwright/` — consultas, testes com `FB` falso e e2e integrado.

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
