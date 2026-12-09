# Spec 003 — Números e pedidos (visão geral, compra, acompanhamento e notificações)

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes do
> código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), das specs 001 e 002 do app, das specs 003, 004, 005 e 006 da API
> (`../wabazsms-api/.spec/specs/`) e do protótipo. Escrita sem rodada de perguntas, a pedido
> do Gabriel (02/12/2026, 23h58: "não é para me perguntar nada"): as decisões que faltavam
> foram tomadas pela recomendação técnica mais simples e estão registradas como ADRs.

| Campo | Valor |
|-------|-------|
| ID | 003 |
| Slug | `numeros-pedidos` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-08 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Entregar o coração do produto no app: o cliente vê um resumo da operação, compra um número
de WhatsApp do Brasil no nível que escolher (Bronze, Silver ou Gold) sabendo o preço e a
regra de "código entregue é venda concluída" antes de confirmar, acompanha o pedido ao vivo
até o código aparecer na tela, cancela quando o provedor permite, pede novo SMS e consulta
o histórico de pedidos e as notificações (HU01, HU02 e HU07 do PRD; RF-PED-01 a RF-PED-12,
RF-NOT-02, RNF-03, RNF-14).

## Contexto

A spec 001 do app entregou a casca (menu, cabeçalho com saldo, sino de notificações, SSE
global com invalidação por recurso, catálogo de componentes) e reservou as rotas `/`,
`/pedidos/novo`, `/pedidos` e `/pedidos/:idPedido` com "Em construção". A spec 002 do app
gera o cliente Orval, troca o contrato provisório pelo real, adapta o sino às rotas reais
de notificação, cria o modo **integrado** do Playwright e a guarda de 2FA. Esta spec
substitui as páginas "Em construção" da área Números e da Visão geral pelas telas reais.

Na API, os pedidos são da spec 006 (preço por nível, criação síncrona com reserva, janela
de 20 min, troca de provedor, cancelamento, novo SMS, linha do tempo), a carteira da 004
(saldo e `CARTEIRA_SALDO_INSUFICIENTE` com `faltaCentavos`), as permissões, notificações e o
SSE da 003, e o provedor Simulado da 005 (número na hora, código depois de
`PROVEDOR_SIMULADO_ATRASO_CODIGO_SEGUNDOS`, 8 s no local, cancelamento mínimo de 30 s).

O protótipo (`../wabazsms-docs/prototipo/`) tem "Dashboard" (saudação "Olá, …", "Resumo da
operação de ativações da sua organização.", cartões de métrica, "Últimas ativações",
"Iniciar nova ativação", "Em andamento"), "Nova ativação" (resumo da compra com saldo atual e
saldo após, confirmação), "Minhas ativações" (tabela com busca e filtros por status) e o
detalhe da ativação (linha do tempo, dados, código de verificação com "Copiar", "Reenviar"
SMS). O PRD técnico muda: sem país, DDD nem modalidade; com seleção de nível; sem BM
obrigatória (a ativação na WABA é opcional e fica na spec 006).

## Escopo

**Dentro do escopo**

- Visão geral (`/`): saudação, cartões de saldo, pedidos em andamento e taxa de sucesso
  dos últimos 30 dias, lista dos pedidos em andamento, últimos pedidos e atalho de compra.
- Comprar número (`/pedidos/novo`): níveis com preço vindo da API, disponibilidade,
  tentativas e janela; resumo com saldo atual e saldo após; aviso do RF-PED-07 com aceite
  obrigatório; confirmação de dinheiro com `Idempotency-Key`; tratamento de cada erro da
  API; ponto de extensão para a ativação na WABA (campo do formulário e linha no resumo).
- Meus pedidos (`/pedidos`): `TabelaDados` com filtros por status, nível, período e quem
  criou, paginação e ordenação na URL.
- Detalhe do pedido (`/pedidos/:idPedido`): status, número e código com copiar, contagem
  regressiva da janela, linha do tempo, dados do pedido, cancelar (habilitado depois de
  `cancelavelApos`), pedir novo SMS, atualização ao vivo por SSE.
- Notificações: página `/notificacoes` (lista paginada, só não lidas, marcar uma e todas,
  abrir o link) e o contador `totalNaoLidas` no sino.
- Mapas de domínio `status-pedido.ts`, `nivel.ts` e `tipo-evento-pedido.ts` em
  `src/compartilhado/dominio/` e o hook `useContagemRegressiva` em
  `src/compartilhado/hooks/`.
- Testes Vitest de tudo e Playwright integrado (API local real, provedor Simulado) de
  compra, código ao vivo, saldo insuficiente e cancelamento.

**Fora do escopo**

- Seção visual de ativação na WABA na compra e o acompanhamento das etapas no detalhe
  (spec 006 do app; aqui só o campo `ativacaoWaba` no esquema e a linha no resumo).
- Página "Números" do protótipo (liberar, suspender e reativar número): o número é
  descartável e a API não tem esse recurso.
- Seleção de país, DDD, modalidade e "Prazo estimado do SMS" do protótipo (ADR-013 do
  produto; PRD técnico, "Diferenças em relação ao protótipo").
- Gráfico "Ativações por dia", busca global (⌘K) e "Atividade recente" do protótipo.
- Cartão de "Gastos" na visão geral (ADR-002: a API não tem rota de resumo).
- Estorno manual e visão de custo e margem (spec 008 do app).
- Recarga de saldo (spec 004 do app; aqui só o atalho para `/carteira/recarga`).
- API pública e webhooks (spec 005 do app).
- Exportação CSV de pedidos (o PRD só pede CSV do extrato).

## Histórias de usuário

- **HU01** — Como Admin, Operador ou Financeiro, quero ver ao entrar o saldo, os pedidos em
  andamento e a taxa de sucesso, para saber como está a operação sem abrir várias telas.
- **HU02** — Como Admin ou Operador, quero escolher o nível, ver o preço e a regra de venda
  concluída e confirmar a compra, para comprar um número sabendo o que vou pagar.
- **HU03** — Como Admin ou Operador, quero ver o número e o código chegarem na tela sem
  recarregar a página, para verificar a conta do WhatsApp na hora.
- **HU04** — Como Admin ou Operador, quero cancelar um pedido sem código quando o provedor
  permitir e pedir novo SMS no mesmo número, para não pagar por número que não funcionou.
- **HU05** — Como membro da organização, quero listar e filtrar os pedidos e ver a linha do
  tempo de cada um, para acompanhar e conferir a operação.
- **HU06** — Como usuário, quero ver e marcar como lidas as notificações (código recebido,
  pedido expirado e outras), para não perder nada importante.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Admin (`ADMIN`) | Compra, cancela, pede novo SMS, lista e filtra por qualquer membro. |
| Operador (`OPERADOR`) | Compra, cancela, pede novo SMS, lista ("Todos" ou "Criados por mim"). |
| Financeiro (`FINANCEIRO`) | Vê visão geral, lista e detalhe só em leitura (`pedidos:ler`). |
| API `wabazsms-api` | Preços, pedidos, saldo, notificações e eventos SSE. |
| Provedor Simulado (local) | Entrega número na hora e código depois de 8 s nos testes integrados. |

## Requisitos Funcionais (EARS)

Visão geral

- **RF01** (HU01) — QUANDO o usuário com organização ativa abrir `/`, o app DEVE exibir a
  saudação "Olá, {primeiro nome}", a descrição "Resumo da operação da sua organização." e os
  cartões "Saldo disponível" (com o reservado como detalhe), "Pedidos em andamento" e "Taxa
  de sucesso (30 dias)", lidos da API. _(evento)_
- **RF02** (HU01) — O app DEVE calcular a taxa de sucesso como o `total` de pedidos com
  status `CODIGO_RECEBIDO` ou `CONCLUIDO` dividido pelo `total` com status
  `CODIGO_RECEBIDO`, `CONCLUIDO`, `EXPIRADO` ou `CANCELADO`, ambos com `de` = hoje − 29 dias
  e `ate` = hoje (`America/Sao_Paulo`), exibida em porcentagem inteira; SE o divisor for
  zero, ENTÃO DEVE exibir "—" com a dica "Sem pedidos finalizados nos últimos 30 dias".
  (ADR-001) _(ubíquo/indesejado)_
- **RF03** (HU01) — O app DEVE listar na visão geral até 5 pedidos em andamento (`CRIADO`
  ou `AGUARDANDO_CODIGO`) e os 5 pedidos mais recentes, cada linha levando ao detalhe; sem
  pedidos, DEVE exibir o `EstadoVazio` com a ação "Comprar número" para quem tem
  `pedidos:criar`. _(ubíquo)_
- **RF04** (HU01) — ONDE o usuário tiver `pedidos:criar`, a visão geral DEVE exibir o cartão
  "Comprar um número" com o texto "Compre um número e receba o código de verificação na
  tela." e o botão "Comprar número". O cabeçalho da página NÃO DEVE repetir "Adicionar
  saldo" nem "Comprar número", que já ficam na barra do topo (spec 001). _(opcional)_

Compra

- **RF05** (HU02) — QUANDO o usuário abrir `/pedidos/novo`, o app DEVE exibir os três níveis
  com preço, quantidade máxima de tentativas e janela em minutos vindos de `GET /v1/precos`;
  SE um nível vier com `disponivel: false` ou `precoCentavos: null`, ENTÃO o app DEVE
  exibi-lo desabilitado com "Indisponível no momento". [RF-PED-01, RF-PED-02] _(evento)_
- **RF06** (HU02) — ENQUANTO um nível estiver escolhido, o app DEVE exibir o resumo com
  nível, preço, saldo disponível atual e saldo após a compra; SE o saldo após for negativo,
  ENTÃO DEVE avisar antes do envio quanto falta e oferecer "Adicionar saldo" (com
  `carteira:recarregar`) ou "Peça a um Admin ou ao Financeiro para recarregar" (sem ela).
  [RF-CAR-08] _(estado/indesejado)_
- **RF07** (HU02) — O app DEVE exibir o texto `avisoVendaConcluida` devolvido por
  `GET /v1/precos` e uma caixa de aceite obrigatória "Li e concordo: com o código entregue, a
  compra está concluída."; ENQUANTO a caixa não estiver marcada, o botão "Comprar número"
  DEVE ficar desabilitado com a dica do motivo. [RF-PED-07, RF-PED-08] _(ubíquo/estado)_
- **RF08** (HU02) — QUANDO o usuário clicar em "Comprar número", o app DEVE abrir a
  confirmação de dinheiro com nível, preço total e (se houver) "Ativar na WABA: {nome de
  exibição}", gerar uma `Idempotency-Key` e, ao confirmar, enviar
  `POST /v1/pedidos { nivel, aceiteVendaConcluida: true, ativacaoWaba? }` com essa chave;
  repetir a confirmação após erro DEVE reutilizar a mesma chave. [RF-API-06] _(evento)_
- **RF09** (HU02, HU03) — QUANDO a API responder `201`, o app DEVE invalidar a lista de
  pedidos e o saldo e navegar para `/pedidos/{id}`. _(evento)_
- **RF10** (HU02) — SE a API responder `CARTEIRA_SALDO_INSUFICIENTE`, ENTÃO o app DEVE
  exibir o `detail` da API e "Faltam {faltaCentavos em reais}" com o atalho do RF06; SE
  responder `PEDIDO_NIVEL_INDISPONIVEL` ou `PEDIDO_SEM_NUMERO_DISPONIVEL`, ENTÃO DEVE exibir o
  `detail`, recarregar os preços e manter a tela; SE responder `PEDIDO_LIMITE_EM_ANDAMENTO`,
  ENTÃO DEVE exibir o `detail` com o atalho "Ver pedidos em andamento"; SE responder
  `IDENTIDADE_EMAIL_NAO_CONFIRMADO` ou `IDENTIDADE_CADASTRO_INCOMPLETO`, ENTÃO DEVE exibir o
  `detail` com o atalho para `/confirmar-email` ou `/completar-cadastro`. Em todos os casos o
  `rastreio` aparece copiável. [RF-CAR-08, RF-PED-10, RF-AUT-06] _(indesejado)_
- **RF11** (HU02) — O formulário de compra DEVE aceitar o campo opcional `ativacaoWaba`
  (`{ wabaId, nomeExibicao }` ou nulo), enviado à API só quando preenchido; a interface que o
  preenche é da spec 006. (ADR-004) _(ubíquo)_

Detalhe e tempo real

- **RF12** (HU03) — QUANDO o usuário abrir `/pedidos/:idPedido`, o app DEVE exibir o selo de
  status, nível, preço, número de telefone formatado com "Copiar", o código recebido em
  destaque com "Copiar" (ou "Aguardando o código…" enquanto não chega), a tentativa atual e a
  máxima, quem criou, origem (App ou API), criado em e finalizado em. [RF-PED-11] _(evento)_
- **RF13** (HU03) — ENQUANTO o pedido estiver `CRIADO`, `AGUARDANDO_CODIGO` ou
  `CODIGO_RECEBIDO` com a janela aberta, o app DEVE exibir a contagem regressiva até
  `janelaExpiraEm` em `mm:ss` e uma barra de progresso da janela, atualizadas a cada segundo.
  [DP-02] _(estado)_
- **RF14** (HU05) — O app DEVE exibir a linha do tempo do pedido na ordem da API, com o rótulo
  em português de cada tipo (`CRIADO`, `NUMERO_OBTIDO`, `AGUARDANDO_CODIGO`, `NOVO_NUMERO`,
  `CODIGO_RECEBIDO`, `NOVO_SMS_SOLICITADO`, `NOVO_CODIGO_RECEBIDO`, `CONCLUIDO`, `CANCELADO`,
  `EXPIRADO`, `ESTORNADO`), a `descricao` da API e a data e hora em `America/Sao_Paulo`.
  [RF-PED-11] _(ubíquo)_
- **RF15** (HU03) — QUANDO o SSE entregar `pedido.atualizado`, o app DEVE invalidar as
  consultas com prefixo `/v1/pedidos` (detalhe e listas), para a tela mostrar o novo número,
  código ou status sem recarregar. [RF-PED-04, RNF-03] _(evento)_
- **RF16** (HU03) — QUANDO o pedido passar a `CANCELADO` com motivo
  `SEM_NUMERO_DISPONIVEL`, o app DEVE exibir "Nenhum número disponível agora. O valor voltou
  para o seu saldo."; QUANDO passar a `EXPIRADO`, "O código não chegou dentro da janela. O
  valor voltou para o seu saldo."; QUANDO passar a `CONCLUIDO`, "Pedido concluído."; ONDE
  houver `estorno`, "Estornado: {valor} em {data}". [RF-PED-05] _(evento)_
- **RF17** (HU03) — ONDE `codigoApagado` for `true`, o app DEVE exibir no lugar do código
  "O código foi apagado 30 dias após o recebimento, como manda a política de retenção."
  [RF-PED-13] _(opcional)_

Cancelar e novo SMS

- **RF18** (HU04) — ONDE o usuário tiver `pedidos:criar` e o pedido estiver
  `AGUARDANDO_CODIGO`, o app DEVE exibir "Cancelar pedido"; ENQUANTO o relógio for anterior a
  `cancelavelApos`, o botão DEVE ficar desabilitado com "Cancelamento disponível em mm:ss" e
  DEVE habilitar sozinho quando o tempo passar. [RF-PED-06] _(opcional/estado)_
- **RF19** (HU04) — QUANDO o usuário confirmar o cancelamento ("O valor de {preço} volta
  inteiro para o seu saldo."), o app DEVE enviar `POST /v1/pedidos/{id}/cancelar` com uma
  `Idempotency-Key` gerada ao abrir a confirmação, invalidar pedidos e saldo e exibir o toast
  "Pedido cancelado". _(evento)_
- **RF20** (HU04) — SE o cancelamento responder `PEDIDO_CANCELAMENTO_ANTES_DO_TEMPO`,
  `PEDIDO_CANCELAMENTO_NAO_PERMITIDO` ou `PEDIDO_CODIGO_JA_RECEBIDO`, ENTÃO o app DEVE exibir
  o `detail` da API e recarregar o pedido. [RF-PED-07] _(indesejado)_
- **RF21** (HU04) — ONDE o usuário tiver `pedidos:criar` e o pedido trouxer
  `podeSolicitarNovoSms: true`, o app DEVE exibir "Pedir novo SMS" (gratuito, sem confirmação
  de dinheiro); QUANDO clicado, DEVE enviar `POST /v1/pedidos/{id}/novo-sms`, desabilitar o
  botão enquanto a chamada estiver pendente e exibir "Novo SMS solicitado"; SE a API
  responder `PEDIDO_NOVO_SMS_INDISPONIVEL`, ENTÃO DEVE exibir o `detail`. [RF-PED-09, DP-03]
  _(opcional/evento/indesejado)_
- **RF22** (HU05) — ENQUANTO o usuário não tiver `pedidos:criar`, o app NÃO DEVE exibir
  "Comprar número", "Cancelar pedido" nem "Pedir novo SMS". [Matriz, DP-08] _(estado)_
- **RF23** (HU05) — SE `GET /v1/pedidos/{id}` responder `PEDIDO_NAO_ENCONTRADO`, ENTÃO o app
  DEVE exibir o `EstadoVazio` "Pedido não encontrado" com "Voltar para pedidos".
  _(indesejado)_

Lista

- **RF24** (HU05) — O app DEVE listar em `/pedidos` os pedidos da organização ativa com as
  colunas Criado em, Número, Nível, Status, Código, Valor e Criado por, paginados (20 por
  página), do mais novo para o mais antigo, com a linha levando ao detalhe. [RF-PED-12]
  _(ubíquo)_
- **RF25** (HU05) — O app DEVE oferecer filtros de status (um ou mais), nível, período (`de`
  e `ate`, no máximo 366 dias) e "Criado por", guardados na URL e enviados à API; SE o
  período passar de 366 dias ou `de` for depois de `ate`, ENTÃO o app DEVE indicar o erro no
  campo sem chamar a API. [RF-PED-12] _(ubíquo/indesejado)_
- **RF26** (HU05) — ONDE o usuário for `ADMIN`, o filtro "Criado por" DEVE listar os membros de
  `GET /v1/membros`; para os demais perfis, DEVE oferecer só "Todos" e "Criados por mim" (o
  `usuarioId` da sessão). (ADR-003) _(opcional)_
- **RF27** (HU05) — SE os filtros não trouxerem resultado, ENTÃO o app DEVE exibir "Nenhum
  pedido encontrado" com "Limpar filtros". _(indesejado)_

Notificações

- **RF28** (HU06) — O sino do cabeçalho DEVE exibir o contador `totalNaoLidas` de
  `GET /v1/notificacoes` (até "9+") e o painel DEVE ter o link "Ver todas" para
  `/notificacoes`. [RF-NOT-02] _(ubíquo)_
- **RF29** (HU06) — QUANDO o usuário abrir `/notificacoes`, o app DEVE listar as notificações
  da mais nova para a mais antiga, paginadas, com título, mensagem, data e marcação de não
  lida, e um filtro "Só não lidas" (`apenasNaoLidas=true`) guardado na URL. _(evento)_
- **RF30** (HU06) — QUANDO o usuário clicar numa notificação, o app DEVE marcá-la como lida
  (`POST /v1/notificacoes/{id}/lida`) e, ONDE ela tiver `link`, navegar para o caminho só se
  ele passar no `caminhoSeguro`; QUANDO clicar em "Marcar todas como lidas", DEVE chamar
  `POST /v1/notificacoes/marcar-todas-lidas` e invalidar as notificações. _(evento)_
- **RF31** (HU06) — QUANDO o SSE entregar `notificacao.criada`, o app DEVE invalidar as
  consultas com prefixo `/v1/notificacoes` (sino e página). _(evento)_

## Requisitos Não-Funcionais

- **RNF01 (tempo real)** — QUANDO a API publicar `pedido.atualizado`, a tela do pedido DEVE
  refletir a mudança em até 2 s (RNF-03 do produto); medido no e2e integrado como
  `horário em que o código aparece na tela − codigoRecebidoEm` ≤ 2 000 ms, na mesma máquina.
  A invalidação do cache acontece em até 100 ms após o evento (RNF05 da 001).
- **RNF02 (acessibilidade)** — `/pedidos/novo`, `/pedidos/:idPedido` e `/` sem violações do
  `@axe-core/playwright` nas regras `wcag2a`, `wcag2aa`, `wcag21aa` e `wcag22aa`; níveis num
  grupo de opções com rótulo; código e número anunciados por `aria-live="polite"` quando
  chegam; contagem regressiva com `role="timer"` e `aria-live="off"` (só o fim é anunciado);
  botão desabilitado com motivo ligado por `aria-describedby`; estado nunca só por cor
  (RNF-14 do produto).
- **RNF03 (desempenho)** — Cada página desta spec é carregada sob demanda (`lazy`); a visão
  geral faz no máximo 5 consultas em paralelo (carteira, em andamento, duas de taxa, últimos)
  e usa `tamanho=1` nas consultas de contagem.
- **RNF04 (segurança)** — O código recebido e o número não vão para `console`, URL, título da
  página nem toast; aparecem só no detalhe do pedido e na lista (RNF-10 e skill `seguranca`).
- **RNF05 (qualidade)** — Cobertura Vitest ≥ 80% nos arquivos desta spec (RNF-12 do produto);
  `pnpm check`, `pnpm test:e2e` e `pnpm test:e2e:integrado` verdes.
- **RNF06 (relógio)** — A contagem regressiva e a habilitação do cancelamento usam o relógio
  local com atualização de 1 s; desvio aceito de até 1 s em relação a `cancelavelApos` (a API
  continua decidindo e responde `PEDIDO_CANCELAMENTO_ANTES_DO_TEMPO`).

## Design técnico

### Rotas do app

| Caminho | Título | Perfis (001, DP-08) | Página |
|---|---|---|---|
| `/` | Visão geral | todos com organização ativa (só plataforma vai para `/plataforma`) | `visao-geral/paginas/pagina-visao-geral.tsx` |
| `/pedidos/novo` | Comprar número | `ADMIN`, `OPERADOR` | `pedidos/paginas/pagina-comprar-numero.tsx` |
| `/pedidos` | Meus pedidos | `ADMIN`, `OPERADOR`, `FINANCEIRO` | `pedidos/paginas/pagina-pedidos.tsx` |
| `/pedidos/:idPedido` | Detalhe do pedido | `ADMIN`, `OPERADOR`, `FINANCEIRO` | `pedidos/paginas/pagina-detalhe-pedido.tsx` |
| `/notificacoes` | Notificações (nova) | todos com sessão | `notificacoes/paginas/pagina-notificacoes.tsx` (ADR-007) |

A trilha do detalhe usa "Pedido {Nível}" (sem o número, RNF04). O menu da 001 não muda
("Comprar número" e "Meus pedidos" na seção Números); `/notificacoes` não entra no menu (é
aberta pelo sino).

### Rotas consumidas (API)

| Rota | Permissão da API | Uso |
|---|---|---|
| `GET /v1/carteira` | `carteira:ler-saldo` | Saldo disponível e reservado (visão geral, resumo da compra) |
| `GET /v1/precos` | `pedidos:ler` | Níveis, preço, disponibilidade, tentativas, janela, `avisoVendaConcluida` |
| `POST /v1/pedidos` | `pedidos:criar`, conta verificada, `Idempotency-Key` | Comprar |
| `GET /v1/pedidos` | `pedidos:ler` | Lista, contagens da visão geral (`tamanho=1`), em andamento, últimos |
| `GET /v1/pedidos/{id}` | `pedidos:ler` | Detalhe |
| `POST /v1/pedidos/{id}/cancelar` | `pedidos:criar`, `Idempotency-Key` | Cancelar |
| `POST /v1/pedidos/{id}/novo-sms` | `pedidos:criar` | Novo SMS |
| `GET /v1/membros` | `equipe:gerenciar` (só `ADMIN`) | Opções do filtro "Criado por" |
| `GET /v1/notificacoes` | sessão | Sino e página |
| `POST /v1/notificacoes/{id}/lida` | sessão | Marcar uma |
| `POST /v1/notificacoes/marcar-todas-lidas` | sessão | Marcar todas |
| `GET /v1/eventos` (SSE, da 001) | `organizacao:ler` | `pedido.atualizado`, `notificacao.criada` |

Tipos (`Precos`, `PedidoDetalhe`, `PedidoResumo`, `Notificacao`, enums `Nivel`,
`StatusPedido`, `TipoEventoPedido`), esquemas Zod e hooks vêm **só** do Orval
(`pnpm api:gerar`), nunca escritos à mão. As telas usam "o hook gerado de
`GET /v1/pedidos/{id}`" etc.; chaves de consulta só pelas funções `get...QueryKey` geradas.

### Telas e componentes (`src/compartilhado/ui`)

**Visão geral (`/`)** — `CabecalhoPagina` (saudação, descrição, ações "Adicionar saldo" e
"Comprar número" com `Botao`), grade de três `CartaoMetrica` (saldo com reservado, em
andamento, taxa de sucesso), `Cartao` "Em andamento" com `TabelaDados` compacta (Número,
Nível, Status com `SeloStatus` pulsante, Expira em), `Cartao` "Últimos pedidos" com
`TabelaDados` compacta (Número, Nível, Status, Valor, Criado em), `Cartao` de atalho "Comprar
um número" (como "Iniciar nova ativação" do protótipo, com `Botao` "Comprar número"),
`Esqueleto` no carregamento, `EstadoVazio` sem pedidos, `Aviso` em erro.

**Comprar número (`/pedidos/novo`)** — `CabecalhoPagina` ("Comprar número", "Escolha o nível
e receba o código de verificação do WhatsApp na tela."), `Cartao` "Nível" com `Escolha` (três
opções: nome, preço em `formatarDinheiro`, "até N tentativas", "janela de N min", e a
descrição do nível do mapa `nivel.ts`), `Cartao` "Resumo da compra" com `ResumoValores`
(Nível, Preço, Saldo atual, Saldo após; linha "Ativar na WABA" quando houver), `Aviso` tom
`alerta` com `avisoVendaConcluida`, `Caixa` de aceite, `Botao` `destaque` "Comprar número",
`ConfirmacaoAcao` (resumo + aviso), `Aviso` de erro com `rastreio`, `Esqueleto`. O espaço da
seção de WABA (spec 006) fica entre "Nível" e "Resumo da compra".

**Meus pedidos (`/pedidos`)** — `CabecalhoPagina` ("Meus pedidos", "Histórico dos números
comprados pela organização.", ação "Comprar número"), `Cartao` com `BarraFiltros` (status por
`SeletorDropdown` múltiplo, nível por `Selecao`, período por dois `Entrada` `type="date"`,
"Criado por" por `SeletorDropdown` com busca para Admin ou `Segmentado` "Todos"/"Criados por
mim"), `TabelaDados` (colunas do RF24; número e código em fonte mono; `MenuAcoes` com "Copiar
número", "Copiar código" e "Ver detalhes"), `Paginacao`, `EstadoVazio` com "Limpar filtros".

**Detalhe (`/pedidos/:idPedido`)** — `CabecalhoPagina` ("Pedido {Nível}", `SeloStatus`, ação
"Voltar"), `Cartao` principal com duas `CaixaCodigo` (Número e Código, cada uma com
`BotaoCopiar`), contagem regressiva com `BarraProgresso`, `Aviso` de situação (RF16, RF17),
`Botao` "Pedir novo SMS" e `Botao` `perigo` "Cancelar pedido" com `ConfirmacaoAcao`;
`Cartao` "Linha do tempo" com `LinhaDoTempo`; `Cartao` "Dados do pedido" com
`ListaChaveValor`; `EstadoVazio` para não encontrado; espaço do cartão de ativação na WABA
(spec 006).

**Notificações (`/notificacoes`)** — `CabecalhoPagina` ("Notificações", ação "Marcar todas
como lidas"), `Cartao` com `Segmentado` "Todas"/"Só não lidas", `TabelaDados` sem cabeçalho
visível (título, mensagem, data; ponto de não lida), `Paginacao`, `EstadoVazio` "Nenhuma
notificação". O painel do sino (`PainelFlutuante`, 001/002) ganha o contador e "Ver todas".

### Domínio e hooks

- `src/compartilhado/dominio/status-pedido.ts` — mapa `StatusPedido → { rotulo, tom,
  pulsar? }`: `CRIADO` "Criado" (info, pulsar), `AGUARDANDO_CODIGO` "Aguardando código"
  (alerta, pulsar), `CODIGO_RECEBIDO` "Código recebido" (sucesso), `CONCLUIDO` "Concluído"
  (sucesso), `CANCELADO` "Cancelado" (neutro), `EXPIRADO` "Expirado" (neutro); com
  `satisfies Record` com chave `StatusPedido`. Fica em `compartilhado` porque visão geral e pedidos
  usam (skill `arquitetura`); as listas `STATUS_EM_ANDAMENTO` e `STATUS_FINALIZADOS` usadas
  no RF02 também.
- `src/compartilhado/dominio/nivel.ts` — `Nivel → { rotulo, descricao }`: Bronze "Uma tentativa
  no provedor mais barato.", Silver "Troca de provedor se o código não chegar.", Gold "Provedor
  com maior taxa de entrega e troca automática." (ADR-008 do produto, sem nome de provedor).
- `src/compartilhado/dominio/tipo-evento-pedido.ts` — rótulos da linha do tempo.
- `src/compartilhado/hooks/use-contagem-regressiva.ts` — recebe uma data ISO (ou nula) e
  devolve `{ segundosRestantes, texto: "mm:ss", terminou }`, com um único intervalo de 1 s,
  limpo ao desmontar; reutilizado pelas specs 004 e 007.
- `src/funcionalidades/pedidos/esquemas/esquema-compra.ts` — Zod do formulário (`nivel`,
  `aceite` verdadeiro, `ativacaoWaba` opcional), derivado do esquema gerado.
- `src/funcionalidades/pedidos/hooks/` — `use-comprar-numero` (mutação + chave de
  idempotência + invalidação de `/v1/pedidos` e `/v1/carteira`), `use-cancelar-pedido`,
  `use-filtros-pedidos` (sobre `useFiltrosUrl`), `use-taxa-sucesso` (na visão geral, em
  `visao-geral/hooks/`).
- Formatação do telefone `+5511988427310` → `+55 11 98842-7310` num utilitário único
  `compartilhado/utilitarios/telefone.ts` (só exibição).

### Tempo real

`RECURSOS_POR_EVENTO` (001) já invalida `/v1/pedidos` e `/v1/carteira` em
`pedido.atualizado` e as notificações em `notificacao.criada` (caminho real `/v1/notificacoes`
depois da 002). Esta spec só confere o mapa e acrescenta o teste do RNF01; a página do detalhe
não abre conexão própria (uma conexão por layout, skill `consumo-api`).

### Contratos (API / dados)

Exemplo de criação (spec 006 da API):

```http
POST /v1/pedidos
Idempotency-Key: 0193a3f2-1111-7000-8000-000000000001
{ "nivel": "SILVER", "aceiteVendaConcluida": true }
→ 201 PedidoDetalhe (status AGUARDANDO_CODIGO com numeroTelefone, ou CANCELADO com motivoCancelamento SEM_NUMERO_DISPONIVEL)
```

Contagens da visão geral:

```http
GET /v1/pedidos?status=CRIADO,AGUARDANDO_CODIGO&tamanho=5          → itens + total (em andamento)
GET /v1/pedidos?status=CODIGO_RECEBIDO,CONCLUIDO&de=2026-11-04&ate=2026-12-03&tamanho=1
GET /v1/pedidos?status=CODIGO_RECEBIDO,CONCLUIDO,EXPIRADO,CANCELADO&de=2026-11-04&ate=2026-12-03&tamanho=1
GET /v1/pedidos?tamanho=5                                           → últimos
```

Erros tratados nesta spec: `PEDIDO_NIVEL_INDISPONIVEL` (422), `PEDIDO_SEM_NUMERO_DISPONIVEL`
(503), `PEDIDO_LIMITE_EM_ANDAMENTO` (422), `PEDIDO_NAO_ENCONTRADO` (404),
`PEDIDO_CANCELAMENTO_NAO_PERMITIDO` (409), `PEDIDO_CANCELAMENTO_ANTES_DO_TEMPO` (422),
`PEDIDO_CODIGO_JA_RECEBIDO` (409), `PEDIDO_NOVO_SMS_INDISPONIVEL` (422),
`CARTEIRA_SALDO_INSUFICIENTE` (422, `faltaCentavos`), `IDENTIDADE_EMAIL_NAO_CONFIRMADO` e
`IDENTIDADE_CADASTRO_INCOMPLETO` (403), `NOTIFICACAO_NAO_ENCONTRADA` (404),
`IDEMPOTENCIA_*` e `LIMITE_REQUISICOES_EXCEDIDO` (tratamento global da 001).
`PEDIDO_ATIVACAO_WABA_INDISPONIVEL` e `META_*` ficam para a 006.

### Integrações externas

Nenhuma direta: o app fala só com a API. No local e nos testes, a API usa o provedor
Simulado e o pagamento simulado; nenhum provedor real de números é chamado.

### Testes de ponta a ponta integrados (`e2e/integrado/pedidos/`)

Usam a infraestrutura da 002 (`playwright.integrado.config.ts`, `criarContaDeTeste()`, stub
do Turnstile, Mailpit). Esta spec cria `e2e/integrado/apoio/saldo.ts` com
`adicionarSaldoSimulado(conta, centavos)`: aceita os Termos (`POST /v1/carteira/termos/aceitar`
com a versão de `GET /v1/carteira`), cria a recarga (`POST /v1/recargas` com
`Idempotency-Key`), chama `POST /v1/recargas/{id}/simular-pagamento` e espera `CONFIRMADA` em
`GET /v1/recargas/{id}` (até 15 s), tudo pelo contexto de requisição autenticado da conta, com
`Origin` igual ao `APP_URL` local.

- `compra.spec.ts` — conta nova com saldo simulado; compra Silver; o número aparece; o código
  aparece sem recarregar (Simulado: 8 s), com a medida do RNF01; saldo do cabeçalho mostra o
  valor reservado e depois capturado; axe em `/pedidos/novo` e `/pedidos/:id`.
- `saldo-insuficiente.spec.ts` — conta nova sem saldo; compra Bronze; mensagem com "Faltam".
- `cancelamento.spec.ts` — só quando a API local roda com
  `PROVEDOR_SIMULADO_COMPORTAMENTO=SEM_CODIGO` (variável `E2E_SIMULADO_SEM_CODIGO=1` no
  ambiente do teste; senão `test.skip` com o motivo): botão desabilitado com contagem, habilita
  após `cancelavelApos` (30 s), cancela e o saldo volta (ADR-006).

## Dependências

- Spec 001 do app (casca, catálogo, SSE, guardas) e spec 002 do app (cliente Orval real,
  sessão com `permissoes`, sino no contrato real, Playwright integrado, `criarContaDeTeste`).
- Specs da API: 003 (permissões, notificações, SSE), 004 (carteira, recargas simuladas para o
  apoio do e2e), 005 (provedor Simulado), 006 (preços e pedidos).
- Spec 004 do app reutiliza `useContagemRegressiva`; a 006 do app preenche `ativacaoWaba` e
  o cartão de ativação no detalhe.

## Decisões técnicas (ADRs)

### ADR-001 — Taxa de sucesso por duas contagens da lista de pedidos (atende: RF02)
- **Contexto:** o PRD técnico pede taxa de sucesso no dashboard, mas a API não tem rota de
  resumo da organização; a lista `GET /v1/pedidos` devolve `total` com filtros de status e
  período.
- **Decisão:** duas chamadas com `tamanho=1` (com código ÷ finalizados, 30 dias) e divisão
  só para exibição; "finalizado" = `CODIGO_RECEBIDO`, `CONCLUIDO`, `EXPIRADO`, `CANCELADO`.
- **Motivo:** usa só o contrato existente, sem regra de negócio relevante na tela (é uma
  razão de contagens). Descartado: baixar todos os pedidos e contar no app (caro e limitado a
  100 por página) e inventar uma rota de resumo.
- **Consequências:** quando a API oferecer um resumo da organização, o hook
  `use-taxa-sucesso` troca as duas chamadas por ela sem mudar a tela.

### ADR-002 — Sem cartão de "Gastos" nesta versão (atende: RF01)
- **Contexto:** o PRD técnico lista "gastos" na visão geral. A soma exigiria percorrer todas
  as páginas do extrato (`carteira:ler-extrato`, que o Operador não tem) ou de pedidos.
- **Decisão:** não exibir o cartão; registrar a lacuna para a API oferecer um resumo da
  organização por período (gasto em pedidos e landings).
- **Motivo:** nenhum dado falso nem cálculo caro no navegador; não inventar rota.
  Descartado: somar a página atual (valor errado) e mostrar o cartão só para Admin e
  Financeiro somando o extrato inteiro (até 50 000 lançamentos).
- **Consequências:** a visão geral tem três cartões em vez de quatro até a API evoluir.

### ADR-003 — Filtro "Criado por" depende do perfil (atende: RF26)
- **Contexto:** `GET /v1/pedidos` aceita `usuarioId`, mas a única rota que lista usuários da
  organização é `GET /v1/membros`, que exige `equipe:gerenciar` (só Admin, com 2FA).
- **Decisão:** Admin escolhe o membro na lista de membros; Operador e Financeiro têm "Todos"
  e "Criados por mim" (o próprio `usuario.id` da sessão). Se `GET /v1/membros` responder 403
  (Admin sem 2FA), o filtro cai para o modo "Todos"/"Criados por mim".
- **Motivo:** atende o RF-PED-12 com o contrato atual. Descartado: montar a lista a partir dos
  `criadoPor` da página carregada (incompleta) e pedir rota nova sem necessidade imediata.
- **Consequências:** lacuna registrada: uma rota de leitura de membros com `pedidos:ler`
  permitiria o filtro completo para todos os perfis.

### ADR-004 — Ponto de extensão da ativação na WABA no próprio formulário (atende: RF11)
- **Contexto:** a ativação na WABA é opcional (RF-META-05) e sua interface é da spec 006; a
  regra de fronteira do ESLint proíbe `pedidos` importar `integracoes-meta`.
- **Decisão:** o esquema da compra já tem `ativacaoWaba` opcional e nulo, o resumo e a
  confirmação mostram a linha "Ativar na WABA" quando preenchido, e a página reserva o espaço
  onde a 006 coloca `funcionalidades/pedidos/componentes/ativacao-waba/`.
- **Motivo:** a 006 só acrescenta componentes na mesma funcionalidade, sem mexer no envio nem
  quebrar a fronteira. Descartado: componente em `compartilhado` com regra de Meta (mistura
  domínio) e deixar a 006 reescrever o formulário.
- **Consequências:** nesta spec `ativacaoWaba` nunca é enviado; teste cobre o envio quando
  preenchido.

### ADR-005 — Contagem regressiva por hook único com relógio local (atende: RF13, RF18)
- **Contexto:** a janela, o tempo para cancelar (`cancelavelApos`) e, nas specs 004 e 007, a
  expiração do Pix e o vencimento da landing precisam de contagem em `mm:ss`. A API diz que o
  app recalcula `podeCancelar` pelo relógio.
- **Decisão:** `useContagemRegressiva` em `compartilhado/hooks`, um `setInterval` de 1 s por
  uso, devolvendo segundos, texto e `terminou`; `podeCancelar` na tela =
  `status === AGUARDANDO_CODIGO && terminou(cancelavelApos)`.
- **Motivo:** um só lugar para a lógica de tempo, testável com relógio falso do Vitest.
  Descartado: `refetchInterval` para saber quando habilita (consulta periódica proibida pela
  skill `consumo-api`) e biblioteca de datas (dependência sem necessidade).
- **Consequências:** desvio de relógio do usuário é tolerado; a API recusa com
  `PEDIDO_CANCELAMENTO_ANTES_DO_TEMPO` e a tela recarrega (RF20).

### ADR-006 — Cancelamento no e2e integrado só com o Simulado sem código (atende: RF18, RF19)
- **Contexto:** o provedor Simulado entrega o código em 8 s e libera o cancelamento só depois
  de 30 s; com o comportamento padrão (`ENTREGA`) o pedido nunca fica cancelável. O
  comportamento é configuração global da API (`PROVEDOR_SIMULADO_COMPORTAMENTO`).
- **Decisão:** o teste integrado de cancelamento roda quando `E2E_SIMULADO_SEM_CODIGO=1`
  (a API local foi iniciada com `SEM_CODIGO`) e é pulado com motivo explícito nos demais
  casos; o cancelamento é coberto sempre pelo Vitest e por um teste do modo simulado da 001
  (`pnpm test:e2e`, `context.route`).
- **Motivo:** não alterar a configuração da API a partir do teste nem esperar 20 min de
  janela. Descartado: rota de teste na API para mudar o comportamento (não existe; não
  inventar).
- **Consequências:** o relatório de execução diz se o teste integrado de cancelamento rodou.

### ADR-007 — Página de notificações numa funcionalidade própria (atende: RF28 a RF31)
- **Contexto:** o sino está em `src/app/layout/notificacoes.tsx` (001); a página nova é uma
  tela comum, acessível a todos os perfis.
- **Decisão:** pasta `src/funcionalidades/notificacoes/` com `paginas/pagina-notificacoes.tsx`
  e `rotas.tsx`; o mapa de rótulos por `tipo` não é necessário (a API manda título e
  mensagem prontos).
- **Motivo:** segue a arquitetura (uma pasta por área, rota `lazy`). Descartado: colocar a
  página em `app/layout` (layout não deve ter página) ou dentro de `pedidos` (notificações
  também são de carteira, Meta e landings).
- **Consequências:** a regra de fronteira do ESLint passa a cobrir a pasta nova sozinha
  (ADR-006 da 001).

### ADR-008 — Novo SMS sem confirmação de dinheiro (atende: RF21)
- **Contexto:** a skill `formularios-erros` exigia perguntar se o novo SMS seria cobrado.
  DP-03 decidiu: gratuito; a API não gera lançamento (RF21 da 006).
- **Decisão:** botão simples com estado de carregamento e toast, sem `ConfirmacaoAcao` nem
  `Idempotency-Key` (a rota não declara o cabeçalho).
- **Motivo:** confirmação extra só atrapalha numa ação sem custo. Descartado: confirmação
  "por garantia".
- **Consequências:** se o DP-03 mudar para cobrado, esta tela passa a exigir confirmação.

### ADR-009 — Saldo pelo hook gerado; contrato provisório apagado (atende: RF01, RF06)
- **Decisão:** o saldo do cabeçalho, da visão geral e da compra vem de `useObterCarteira` (cliente Orval). `contrato-provisorio.ts` e o teste dele foram apagados, o que encerra a ADR-041 do PRD.
- **Motivo:** a API publicou `GET /v1/carteira` (spec 004 da API), e o projeto só usa o cliente gerado.

### ADR-010 — `ErroApi.faltaCentavos` (atende: RF10)
- **Decisão:** `ErroApi` lê a extensão `faltaCentavos` do Problem Details de `CARTEIRA_SALDO_INSUFICIENTE` para mostrar "Faltam R$ X".
- **Motivo:** é o único lugar onde o valor que falta chega ao app.

### ADR-011 — Componentes do catálogo estendidos, não recriados (atende: RF12, RF28, RNF02)
- **Decisão:** `CaixaCodigo` ganhou `rotuloCopiar` e `textoCopiar` (mostra o número formatado e copia o E.164), e a região viva fica sempre no DOM para anunciar número e código. `PainelFlutuante` ganhou `rodape` ("Ver todas" no sino).
- **Motivo:** a regra é não recriar padrão que existe em `src/compartilhado/ui`.

### ADR-012 — Links de notificação só internos (atende: RF30)
- **Decisão:** `caminhoInterno()` decide a navegação no sino e na página de notificações; link que não é interno (por exemplo `//site.com`) só marca a notificação como lida.
- **Motivo:** evita redirecionamento aberto a partir de dado vindo da API.

### ADR-013 — Erros da compra e do cancelamento dentro da confirmação (atende: RF08, RF19, RF20)
- **Decisão:** o erro aparece no próprio `ConfirmacaoAcao`, com "Tentar de novo" usando a mesma `Idempotency-Key`; fechar descarta a chave. Nas recusas de estado (RF20) a confirmação fecha, mostra o `detail` e recarrega o pedido.
- **Motivo:** repetir com a mesma chave não cobra duas vezes; recusa de estado pede a tela atualizada.

### ADR-014 — Ativação na WABA como seção injetada na compra (atende: RF11)
- **Decisão:** a página de compra recebe a prop `SecaoAtivacaoWaba`; sem ela, o campo `ativacaoWaba` não vai no corpo. Detalha a ADR-004.
- **Motivo:** a spec 006 do app encaixa a seção sem mexer no envio, e o RF11 fica testável agora.

### ADR-015 — Filtros na URL no formato da API (atende: RF25 a RF27)
- **Decisão:** `status=A,B` na URL igual ao parâmetro da API; sem ordenação na URL (a API não tem esse parâmetro e ordena do mais novo para o mais antigo). Período inválido mostra erro no campo "Até" e o estado vazio "Período inválido", sem chamar a API.
- **Motivo:** a URL e a chamada usam o mesmo texto; nada de consulta com período que a API recusaria.

### ADR-016 — Saldo insuficiente avisa sem travar a compra (atende: RF06, RF10)
- **Decisão:** a tela mostra "Faltam R$ X", mas o botão "Comprar número" continua habilitado; quem decide é a API.
- **Motivo:** o saldo na tela pode estar desatualizado (recarga confirmada em outra aba).

### ADR-017 — Ajustes ao contrato real da API (atende: RF02, RF19, RF23, RF26)
- **Decisão:** `PedidoResumo` não tem `janelaExpiraEm`, então a tabela "Em andamento" mostra "Criado em". O cancelamento envia `Idempotency-Key` pela opção `request` do hook (a API exige, o OpenAPI não declara). 400 e 404 no detalhe viram "Pedido não encontrado". O filtro "Criado por" lista até 100 membros (`tamanho` máximo da API). Preço nulo é nível indisponível. Valor negativo usa o hífen do `formatarDinheiro`.
- **Motivo:** o contrato publicado vale sobre o texto da spec.

### ADR-018 — Título da trilha definido pela página (atende: RNF04)
- **Decisão:** `useDefinirTituloRota(titulo)` deixa a página informar o título da trilha enquanto está montada, com prioridade sobre `handle.titulo`. O detalhe usa "Pedido {Nível}", sem o número.
- **Motivo:** o título depende do pedido carregado, e o `handle` da rota é fixo.

### ADR-019 — Detalhes da execução (atende: RF16, RF21, RF24)
- **Decisão:** ações do pedido num hook só (`use-acoes-pedido`), sem `use-cancelar-pedido` nem `use-filtros-pedidos` (a página usa `useFiltrosUrl` direto). `CANCELADO` com motivo `CLIENTE` mostra "Pedido cancelado. O valor voltou para o seu saldo.". A célula do `MenuAcoes` na lista para a propagação de clique e teclado, para não abrir o detalhe.
- **Motivo:** menos arquivos para a mesma regra; o texto cobre um caso que a spec não definiu.

## Riscos e trade-offs

- Taxa de sucesso por contagens depende dos filtros da lista → teste de contrato com MSW e
  troca simples quando houver rota de resumo (ADR-001).
- SSE perdido durante queda de rede → a 001 reconecta e invalida `/v1/pedidos` ao reconectar.
- Relógio do usuário adiantado habilita "Cancelar" cedo → a API recusa e a tela explica
  (RF20).
- Teste integrado depende da API local completa (compose, seed, Simulado) → `globalSetup` da
  002 falha com mensagem clara se `GET /v1/saude` não responder.
- Limite de cadastro (10/min por IP) nos testes integrados → `workers: 1` e uma conta por
  arquivo de teste.

### Lacunas do contrato da API

1. Não há rota de resumo da organização (gasto por período, contagens por status): sem
   cartão de "Gastos" e taxa por duas contagens (ADR-001, ADR-002).
2. Não há rota para listar usuários da organização para quem tem só `pedidos:ler`: filtro
   "Criado por" limitado (ADR-003).
3. O comportamento do provedor Simulado só muda por variável global da API: cancelamento no
   e2e integrado condicionado (ADR-006).

## Critérios de aceitação

- [ ] (RF01) Vitest: com MSW devolvendo `saldoDisponivelCentavos: 18450` e
  `saldoReservadoCentavos: 1300`, a visão geral DEVE mostrar "R$ 184,50" e "Reservado: R$ 13,00"
  e "Olá, Maria" para o nome "Maria Souza".
- [ ] (RF02) Vitest: com totais 9 e 12, o cartão DEVE mostrar "75%"; com divisor 0, "—" e a dica.
  As duas chamadas DEVEM levar os status do RF02, `tamanho=1` e `de`/`ate` de 30 dias.
- [ ] (RF03) Vitest: sem pedidos, DEVE aparecer "Comprar número" no `EstadoVazio` para Operador e
  NÃO DEVE aparecer para Financeiro.
- [ ] (RF04) Vitest: Financeiro não vê o cartão "Comprar um número" nem "Adicionar saldo" na
  página; Operador vê o cartão e não vê "Adicionar saldo" na página.
- [ ] (RF05) Vitest: nível Gold com `precoCentavos: null` DEVE aparecer desabilitado com
  "Indisponível no momento"; Bronze DEVE mostrar "R$ 9,00", "até 1 tentativa" e "janela de 20 min".
- [ ] (RF06) Vitest: saldo 500 e Silver 1300 DEVEM mostrar "Saldo após: −R$ 8,00" e o aviso
  "Faltam R$ 8,00", com "Adicionar saldo" para Admin e a frase para pedir recarga ao Operador.
- [ ] (RF07) Vitest: o texto `avisoVendaConcluida` da API DEVE aparecer; sem marcar a caixa,
  "Comprar número" DEVE estar desabilitado com a dica ligada por `aria-describedby`.
- [ ] (RF08) Vitest: confirmar DEVE enviar `POST /v1/pedidos` com `{ nivel: "SILVER",
  aceiteVendaConcluida: true }` e `Idempotency-Key`; após um 503, "Tentar de novo" DEVE enviar a
  mesma chave; fechar e reabrir a confirmação DEVE gerar outra.
- [ ] (RF09) Vitest: `201` DEVE navegar para `/pedidos/{id}` e invalidar `/v1/pedidos` e
  `/v1/carteira`.
- [ ] (RF10) Vitest: `CARTEIRA_SALDO_INSUFICIENTE` com `faltaCentavos: 350` DEVE mostrar
  "Faltam R$ 3,50" e o `rastreio`; `PEDIDO_LIMITE_EM_ANDAMENTO` DEVE mostrar "Ver pedidos em
  andamento"; `IDENTIDADE_EMAIL_NAO_CONFIRMADO` DEVE mostrar o atalho para `/confirmar-email`.
- [ ] (RF11) Vitest: com `ativacaoWaba` preenchido no estado do formulário, o corpo DEVE incluir
  `ativacaoWaba` e o resumo DEVE mostrar "Ativar na WABA: {nome}"; vazio, o corpo NÃO DEVE ter
  o campo.
- [ ] (RF12) Vitest: o detalhe DEVE mostrar "+55 11 98842-7310", "Copiar", o código "482915"
  quando presente e "Aguardando o código…" quando nulo, "Tentativa 1 de 2" e "Origem: App".
- [ ] (RF13) Vitest (relógio falso): com `janelaExpiraEm` a 125 s, DEVE mostrar "02:05" e,
  1 s depois, "02:04".
- [ ] (RF14) Vitest: cada tipo da linha do tempo DEVE ter rótulo em português (o `satisfies` do
  mapa falha no typecheck se faltar um).
- [ ] (RF15) Vitest: um `pedido.atualizado` na fonte de eventos falsa DEVE invalidar o detalhe
  aberto e a tela DEVE mostrar o código novo devolvido pelo MSW.
- [ ] (RF15, RNF01) Playwright integrado (`compra.spec.ts`): o código DEVE aparecer sem recarregar
  e `instante de exibição − codigoRecebidoEm` DEVE ser ≤ 2 000 ms.
- [ ] (RF16) Vitest: `201` com `CANCELADO` e `SEM_NUMERO_DISPONIVEL` DEVE mostrar "Nenhum número
  disponível agora. O valor voltou para o seu saldo."; `EXPIRADO` DEVE mostrar o texto de expiração.
- [ ] (RF17) Vitest: `codigoApagado: true` DEVE mostrar o texto de retenção e nenhum código.
- [ ] (RF18) Vitest (relógio falso): antes de `cancelavelApos` o botão DEVE estar desabilitado
  com "Cancelamento disponível em 00:30"; depois DEVE habilitar sem nova consulta.
- [ ] (RF19) Vitest: confirmar DEVE enviar `POST /v1/pedidos/{id}/cancelar` com
  `Idempotency-Key` e mostrar "Pedido cancelado". Playwright integrado (`cancelamento.spec.ts`,
  com `E2E_SIMULADO_SEM_CODIGO=1`): o saldo disponível do cabeçalho DEVE voltar ao valor anterior.
- [ ] (RF20) Vitest: `PEDIDO_CODIGO_JA_RECEBIDO` DEVE mostrar o `detail` e recarregar o pedido.
- [ ] (RF21) Vitest: com `podeSolicitarNovoSms: true`, clicar DEVE chamar
  `POST /v1/pedidos/{id}/novo-sms` sem `Idempotency-Key` e mostrar "Novo SMS solicitado";
  `PEDIDO_NOVO_SMS_INDISPONIVEL` DEVE mostrar o `detail`.
- [ ] (RF22) Vitest: com sessão de Financeiro, o detalhe NÃO DEVE ter "Cancelar pedido" nem
  "Pedir novo SMS".
- [ ] (RF23) Vitest: 404 `PEDIDO_NAO_ENCONTRADO` DEVE mostrar "Pedido não encontrado" e "Voltar
  para pedidos".
- [ ] (RF24) Vitest: a tabela DEVE ter as colunas do RF24 e a linha DEVE navegar para o detalhe.
- [ ] (RF25) Vitest: escolher status "Aguardando código" e "Expirado" DEVE pôr
  `status=AGUARDANDO_CODIGO,EXPIRADO` na URL e na chamada; período de 400 dias DEVE mostrar erro
  no campo e não chamar a API.
- [ ] (RF26) Vitest: Admin vê os membros de `GET /v1/membros`; Operador vê só "Todos" e "Criados
  por mim", e "Criados por mim" DEVE enviar o `usuarioId` da sessão; 403 em membros DEVE cair
  no modo simples.
- [ ] (RF27) Vitest: lista vazia com filtros DEVE mostrar "Nenhum pedido encontrado" e "Limpar
  filtros" volta a URL sem filtros.
- [ ] (RF28) Vitest: `totalNaoLidas: 12` DEVE mostrar "9+" no sino e o painel DEVE ter "Ver todas".
- [ ] (RF29) Vitest: "Só não lidas" DEVE pôr `apenasNaoLidas=true` na URL e na chamada.
- [ ] (RF30) Vitest: clicar numa notificação com `link: "/pedidos/abc"` DEVE chamar
  `POST /v1/notificacoes/{id}/lida` e navegar; com `link: "//site.com"` NÃO DEVE navegar;
  "Marcar todas como lidas" DEVE chamar a rota de todas.
- [ ] (RF31) Vitest: `notificacao.criada` DEVE invalidar `/v1/notificacoes`.
- [ ] (RF10) Playwright integrado (`saldo-insuficiente.spec.ts`): conta nova sem saldo, compra
  Bronze DEVE mostrar a mensagem da API com "Faltam".
- [ ] (RNF02) Playwright integrado: axe sem violações `wcag2a/2aa/21aa/22aa` em `/`,
  `/pedidos/novo` e `/pedidos/:idPedido`.
- [ ] (RNF03) `pnpm build` DEVE gerar um pedaço separado para cada página desta spec.
- [ ] (RNF04) Vitest: nenhum `console` é chamado com o código; o `document.title` do detalhe NÃO
  DEVE conter o número.
- [ ] (RNF05) `pnpm check` verde com cobertura ≥ 80%; `pnpm test:e2e` e `pnpm test:e2e:integrado`
  verdes.

## Plano de implementação

1. Conferir no cliente gerado (`pnpm api:gerar`) os nomes de `Precos`, `PedidoDetalhe`,
   `PedidoResumo`, `Notificacao` e enums; registrar no relatório qualquer diferença da spec
   006 da API.
2. Domínio: `status-pedido.ts`, `nivel.ts`, `tipo-evento-pedido.ts`, utilitário `telefone.ts`,
   com testes.
3. Hook `useContagemRegressiva` com teste de relógio falso.
4. Página de compra: esquema, `use-comprar-numero`, níveis, resumo, aviso e aceite,
   confirmação, erros; testes.
5. Página de detalhe: dados, códigos, contagem, linha do tempo, cancelar, novo SMS, estados
   finais; testes (inclui SSE com fonte falsa).
6. Página de lista: filtros na URL, "Criado por" por perfil, tabela, paginação; testes.
7. Visão geral: cartões, taxa de sucesso, em andamento, últimos, atalho; testes.
8. Notificações: pasta `funcionalidades/notificacoes`, página, contador e "Ver todas" no sino;
   testes.
9. Remover as `PaginaEmConstrucao` dessas rotas e registrar `/notificacoes` no roteador.
10. e2e integrado: `apoio/saldo.ts`, `compra.spec.ts`, `saldo-insuficiente.spec.ts`,
    `cancelamento.spec.ts`; teste de cancelamento no modo simulado da 001.
11. `pnpm check`, `pnpm test:e2e`, `pnpm test:e2e:integrado`; conferência visual contra o
    protótipo (Dashboard, Nova ativação, Minhas ativações, detalhe).

## Skills relacionadas

- `.agents/skills/arquitetura/` — pastas `pedidos`, `visao-geral`, `notificacoes`; domínio
  compartilhado; fronteiras.
- `.agents/skills/componentes-design/` — `TabelaDados`, `Escolha`, `ResumoValores`,
  `CaixaCodigo`, `LinhaDoTempo`, `SeloStatus`, acessibilidade.
- `.agents/skills/consumo-api/` — hooks gerados, invalidação, `Idempotency-Key`, SSE.
- `.agents/skills/formularios-erros/` — confirmação de dinheiro, erros por código, saldo
  insuficiente.
- `.agents/skills/seguranca/` — permissões na tela, código fora de log e URL, `caminhoSeguro`.
- `.agents/skills/convencoes/` — dinheiro, datas e nomes.
- `.agents/skills/tecnologias/tanstack-query/`, `tecnologias/react-router/`,
  `tecnologias/orval/`, `tecnologias/vitest/`, `tecnologias/playwright/`.

## Checklist de autorrevisão da spec

- [x] Nenhum marcador de clarificação pendente.
- [x] Todo RF é observável, testável e usa um padrão EARS.
- [x] Todo RF rastreia a uma história de usuário; todo critério rastreia a um RF.
- [x] "Fora do escopo" está preenchido.
- [x] RNF são mensuráveis (sem termos vagos).
- [x] Critérios de aceitação são verificáveis.
- [x] Toda ADR tem motivo e alternativas descartadas.
- [x] A spec não contém código de produção (descreve o quê/porquê, não o como).
- [x] Sem complexidade não justificada (sem "pode vir a precisar").
