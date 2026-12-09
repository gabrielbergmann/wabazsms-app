# Spec 004 — Carteira e recargas (saldo, Termos, recarga Pix, histórico e extrato)

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes do
> código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), das specs 001, 002 e 003 do app, das specs 003 e 004 da API
> (`../wabazsms-api/.spec/specs/`) e do protótipo. Escrita sem rodada de perguntas, a pedido
> do Gabriel (02/12/2026, 23h58: "não é para me perguntar nada"): as decisões que faltavam
> foram tomadas pela recomendação técnica mais simples e estão registradas como ADRs.

| Campo | Valor |
|-------|-------|
| ID | 004 |
| Slug | `carteira-recargas` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-08 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Dar ao Admin e ao Financeiro da organização o controle do dinheiro pré-pago: ver saldo
disponível e reservado, aceitar os Termos antes da primeira recarga, recarregar por Pix
vendo o QR Code, o Pix Copia e Cola e o prazo, acompanhar a confirmação ao vivo, consultar
o histórico de recargas e o extrato com filtros e exportar o extrato em CSV (HU03 e HU06 do
PRD; RF-CAR-02, RF-CAR-03, RF-CAR-06, RF-CAR-07, RNF-03, RNF-14).

## Contexto

A spec 001 do app entregou a casca com o saldo no cabeçalho (`GET /v1/carteira`), o SSE
global (`carteira.atualizada` já invalida `/v1/carteira`) e reservou `/carteira`,
`/carteira/recarga` e `/carteira/extrato` com "Em construção" para `ADMIN` e `FINANCEIRO`.
A spec 002 do app gera o cliente Orval e cria o modo integrado do Playwright. A spec 003 do
app cria `useContagemRegressiva` e o apoio de e2e `adicionarSaldoSimulado`.

Na API, a spec 004 entrega carteira por lançamentos imutáveis, Termos versionados, recarga
Pix entre R$ 10,00 e R$ 2.000,00 com expiração de 30 min (DP-15), extrato com filtros, CSV
(`extrato-AAAA-MM-DD.csv`, até 50 000 linhas) e o adaptador de pagamento simulado
(`PAGAMENTOS_ADAPTADOR=simulado`): Copia e Cola `PIX-SIMULADO-{id}`, sem QR Code nem link,
`simulavel: true` e a rota `POST /v1/recargas/{id}/simular-pagamento`. O crédito publica
`carteira.atualizada` e cria a notificação `carteira.recarga_confirmada` (link `/carteira`).

O protótipo (`../wabazsms-docs/prototipo/`) tem "Carteira" ("Saldo pré-pago utilizado nas
aquisições de números.", cartões de saldo, "Movimentações recentes"), o modal "Adicionar
saldo" (valores sugeridos, "Ou informe outro valor", QR Code, "Escaneie o QR Code ou use o
Pix copia e cola.", "Simular pagamento recebido", "Recarga confirmada") e "Histórico
financeiro" ("Todas as movimentações da carteira.", "Exportar CSV", colunas Data, Descrição,
Tipo, Valor, Saldo após). Esta spec troca o modal por páginas com endereço próprio
(ADR-001) e acrescenta Termos, histórico de recargas e o saldo reservado.

## Escopo

**Dentro do escopo**

- Página da carteira (`/carteira`): saldo disponível e reservado, situação dos Termos,
  movimentações recentes, recargas recentes e atalhos.
- Termos de Uso antes da primeira recarga e a cada nova versão (link para o texto, aceite).
- Recarga (`/carteira/recarga`): valores sugeridos, valor livre dentro do limite da API,
  confirmação com `Idempotency-Key`, criação da cobrança Pix.
- Detalhe da recarga (`/carteira/recargas/:idRecarga`): QR Code, Copia e Cola com copiar,
  link de pagamento, contagem regressiva, status ao vivo, "Simular pagamento recebido" só
  quando a API disser que a recarga é simulável.
- Histórico de recargas (`/carteira/recargas`), paginado e filtrável por status.
- Extrato (`/carteira/extrato`): filtros por tipo e período, paginação, ligação com o pedido
  ou a recarga de origem e exportação CSV.
- Mapas `status-recarga.ts` e `tipo-lancamento.ts` em `src/compartilhado/dominio/`.
- Evolução compatível do `cliente-http.ts` para devolver `Blob` quando a resposta não for
  JSON (CSV).
- Entrada `/v1/recargas` acrescentada a `carteira.atualizada` no mapa do SSE.
- Testes Vitest de tudo e Playwright integrado (API local real, pagamento simulado) de
  Termos, recarga ao vivo, extrato e CSV.

**Fora do escopo**

- Ajuste manual de saldo e visão das recargas de todas as organizações (spec 008 do app).
- Pagamento real no Mercado Pago, cartão, boleto ou outro meio (só Pix, e nos testes só o
  simulado; nenhum serviço pago é chamado).
- Devolução de saldo em dinheiro, saque e expiração de saldo (proibidos pelo RF-CAR-07).
- Texto dos Termos de Uso (é da landing e do jurídico; o app só abre a `url` da API).
- Nota fiscal e recibo de recarga.
- Gráficos de gasto por período e cartão de "Gastos" (lacuna registrada na spec 003).
- Cancelamento de uma recarga pendente (a API não tem a rota; o Pix expira sozinho).
- Alertas de saldo baixo.

## Histórias de usuário

- **HU01** — Como Admin ou Financeiro, quero ver o saldo disponível e o reservado e as
  últimas movimentações, para saber quanto posso gastar.
- **HU02** — Como Admin ou Financeiro, quero ler e aceitar os Termos antes da primeira
  recarga, para saber que o saldo não expira nem é devolvido em dinheiro.
- **HU03** — Como Admin ou Financeiro, quero gerar um Pix no valor que escolher e ver a
  confirmação chegar na tela, para recarregar sem sair do app.
- **HU04** — Como Admin ou Financeiro, quero consultar as recargas feitas e retomar uma
  pendente, para conferir pagamentos.
- **HU05** — Como Admin ou Financeiro, quero filtrar o extrato e exportá-lo em CSV, para
  conferir e prestar contas.
- **HU06** — Como desenvolvedor, quero simular o pagamento de um Pix no ambiente local,
  para testar o fluxo inteiro sem dinheiro real.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Admin (`ADMIN`) | Vê saldo e extrato, aceita Termos, recarrega, simula pagamento no local. |
| Financeiro (`FINANCEIRO`) | Mesmo que o Admin nesta feature. |
| Operador (`OPERADOR`) | Não acessa as páginas da carteira (vê só o saldo no cabeçalho, da 001). |
| API `wabazsms-api` | Saldo, Termos, recargas, extrato, CSV e eventos SSE. |
| Adaptador de pagamento simulado (local) | Cria o Pix simulado e confirma quando simulado. |

## Requisitos Funcionais (EARS)

Carteira

- **RF01** (HU01) — QUANDO o usuário abrir `/carteira`, o app DEVE exibir "Saldo disponível"
  e "Saldo reservado" (com a dica "Valor separado para pedidos em andamento") em
  `formatarDinheiro`, lidos de `GET /v1/carteira`, e o texto fixo "O saldo não expira e não é
  devolvido em dinheiro." [RF-CAR-06, RF-CAR-07] _(evento)_
- **RF02** (HU01) — ONDE o usuário tiver `carteira:ler-extrato`, a página da carteira DEVE
  listar os 5 lançamentos mais recentes com "Ver extrato completo" e as 5 recargas mais
  recentes com "Ver todas as recargas"; uma recarga `PENDENTE` com o Pix ainda válido DEVE
  ter a ação "Continuar pagamento". _(opcional)_
- **RF03** (HU01) — ONDE o usuário tiver `carteira:recarregar`, a página da carteira DEVE
  exibir "Adicionar saldo" no cabeçalho; ENQUANTO `termos.aceitos` for `false`, DEVE exibir o
  `Aviso` "Aceite os Termos de Uso para fazer a primeira recarga." com o atalho para
  `/carteira/recarga`. _(opcional/estado)_
- **RF04** (HU01) — QUANDO o SSE entregar `carteira.atualizada`, o app DEVE invalidar as
  consultas com prefixo `/v1/carteira` (saldo, lançamentos) e `/v1/recargas`, para saldo,
  extrato e recargas mudarem sem recarregar. [RNF-03] _(evento)_

Termos

- **RF05** (HU02) — ENQUANTO `termos.aceitos` for `false`, a página `/carteira/recarga` DEVE
  exibir, antes do formulário de valor, o passo "Termos de Uso" com o link "Ler os Termos de
  Uso (versão {versaoAtual})" para `termos.url` em nova aba, o resumo "O saldo não expira e
  não é devolvido em dinheiro." e a caixa obrigatória "Li e aceito os Termos de Uso".
  [RF-CAR-07] _(estado)_
- **RF06** (HU02) — QUANDO o usuário marcar a caixa e clicar em "Aceitar e continuar", o app
  DEVE enviar `POST /v1/carteira/termos/aceitar { versao: {versaoAtual} }`, invalidar
  `/v1/carteira` e mostrar o formulário de valor. _(evento)_
- **RF07** (HU02) — SE a API responder `CARTEIRA_TERMOS_VERSAO_DESATUALIZADA` ou, ao criar a
  recarga, `CARTEIRA_TERMOS_NAO_ACEITOS`, ENTÃO o app DEVE exibir o `detail`, recarregar
  `GET /v1/carteira` e voltar ao passo dos Termos com a versão nova. _(indesejado)_

Recarga

- **RF08** (HU03) — O formulário de recarga DEVE oferecer os valores sugeridos R$ 50, R$ 100,
  R$ 200 e R$ 500 e o campo "Ou informe outro valor", aceitando só valores entre
  `recarga.minimaCentavos` e `recarga.maximaCentavos` de `GET /v1/carteira`; SE o valor
  ficar fora do limite, ENTÃO o app DEVE mostrar no campo "Informe um valor entre R$ 10,00 e
  R$ 2.000,00" (com os limites da API) sem chamar a API. [RF-CAR-02] _(ubíquo/indesejado)_
- **RF09** (HU03) — QUANDO o usuário clicar em "Gerar Pix", o app DEVE abrir a confirmação
  com o valor e o texto "O saldo não expira e não é devolvido em dinheiro.", gerar uma
  `Idempotency-Key` e, ao confirmar, enviar `POST /v1/recargas { valorCentavos }`; repetir
  após erro DEVE reutilizar a mesma chave. [RF-API-06] _(evento)_
- **RF10** (HU03) — QUANDO a API responder `201`, o app DEVE navegar para
  `/carteira/recargas/{id}` e invalidar `/v1/recargas`. _(evento)_
- **RF11** (HU03) — SE a criação responder `PAGAMENTO_COBRANCA_INDISPONIVEL`,
  `CARTEIRA_RECARGA_FORA_DO_LIMITE`, `IDENTIDADE_EMAIL_NAO_CONFIRMADO` ou
  `IDENTIDADE_CADASTRO_INCOMPLETO`, ENTÃO o app DEVE exibir o `detail` da API com o `rastreio`
  copiável e, nos dois últimos, o atalho para `/confirmar-email` ou `/completar-cadastro`;
  `erros[]` de validação DEVEM aparecer no campo de valor. [RF-AUT-06, RNF-11] _(indesejado)_

Detalhe da recarga

- **RF12** (HU03) — QUANDO o usuário abrir `/carteira/recargas/:idRecarga`, o app DEVE exibir
  o selo de status, o valor, a data de criação e, ENQUANTO a recarga estiver `PENDENTE` e o
  relógio for anterior a `expiraEm`, o QR Code (quando `pix.qrCodeBase64` existir), o Pix
  Copia e Cola com "Copiar", o "Abrir link de pagamento" (quando `pix.linkPagamento` existir,
  em nova aba) e a contagem regressiva "Expira em mm:ss". [RF-CAR-03] _(evento/estado)_
- **RF13** (HU03) — ONDE `pix.qrCodeBase64` for nulo, o app DEVE exibir no lugar do QR Code
  "QR Code indisponível. Use o Pix Copia e Cola."; ONDE `simulavel` for `true`, DEVE exibir o
  selo "Pix simulado (ambiente de teste)". _(opcional)_
- **RF14** (HU06) — ONDE `simulavel` for `true`, o status for `PENDENTE` e o usuário tiver
  `carteira:recarregar`, o app DEVE exibir "Simular pagamento recebido"; QUANDO clicado, DEVE
  enviar `POST /v1/recargas/{id}/simular-pagamento` sem corpo, desabilitar o botão e mostrar
  "Pagamento simulado. Aguardando a confirmação…". ENQUANTO `simulavel` for `false`, o botão
  NÃO DEVE existir na página. (ADR-003) _(opcional/evento/estado)_
- **RF15** (HU03) — QUANDO a recarga passar a `CONFIRMADA` (pelo SSE do RF04), o app DEVE
  trocar o Pix pelo `Aviso` de sucesso "Recarga confirmada. {valor} entrou no seu saldo.",
  exibir `confirmadaEm` e as ações "Ver extrato" e, ONDE o usuário tiver `pedidos:criar`,
  "Comprar número". _(evento)_
- **RF16** (HU03) — QUANDO a contagem chegar a zero com a recarga `PENDENTE`, o app DEVE
  recarregar a recarga uma única vez e exibir "Este Pix expirou. Gere uma nova recarga." com o
  botão "Nova recarga", escondendo o QR Code e o Copia e Cola; o mesmo texto DEVE aparecer
  para o status `EXPIRADA`. (ADR-004) _(evento)_
- **RF17** (HU03) — ONDE o status for `FALHOU`, o app DEVE exibir "Não foi possível gerar ou
  concluir este Pix. Gere uma nova recarga."; ONDE for `EM_ANALISE`, "O pagamento está em
  análise pela nossa equipe. O saldo entra assim que a análise terminar." _(opcional)_
- **RF18** (HU06) — SE a simulação responder `PAGAMENTO_SIMULACAO_INDISPONIVEL` ou
  `PAGAMENTO_RECARGA_NAO_PENDENTE`, ENTÃO o app DEVE exibir o `detail` e recarregar a recarga.
  _(indesejado)_
- **RF19** (HU04) — SE `GET /v1/recargas/{id}` responder `PAGAMENTO_RECARGA_NAO_ENCONTRADA`,
  ENTÃO o app DEVE exibir o `EstadoVazio` "Recarga não encontrada" com "Voltar para a
  carteira". _(indesejado)_

Histórico de recargas

- **RF20** (HU04) — O app DEVE listar em `/carteira/recargas` as recargas da organização,
  da mais nova para a mais antiga, paginadas (20 por página), com as colunas Criada em,
  Valor, Status e Confirmada em, a linha levando ao detalhe e um filtro de status guardado na
  URL. _(ubíquo)_
- **RF21** (HU04) — SE não houver recargas, ENTÃO o app DEVE exibir "Nenhuma recarga ainda"
  com "Adicionar saldo" para quem tem `carteira:recarregar`; SE os filtros não trouxerem
  resultado, "Nenhuma recarga encontrada" com "Limpar filtros". _(indesejado)_

Extrato

- **RF22** (HU05) — O app DEVE listar em `/carteira/extrato` os lançamentos com as colunas
  Data, Descrição, Tipo, Valor (efeito no disponível, com sinal escrito "+" ou "−"),
  Reservado (efeito no reservado, quando diferente de zero) e Saldo após (disponível),
  paginados (20 por página), do mais novo para o mais antigo. [RF-CAR-06] _(ubíquo)_
- **RF23** (HU05) — O app DEVE oferecer filtros de tipo (um ou mais entre `CREDITO`,
  `RESERVA`, `CAPTURA`, `LIBERACAO`, `ESTORNO`, `AJUSTE`, com rótulos em português) e de
  período (`de` e `ate`), guardados na URL; SE `de` for depois de `ate`, ENTÃO o app DEVE
  indicar o erro no campo sem chamar a API. [RF-CAR-06] _(ubíquo/indesejado)_
- **RF24** (HU05) — ONDE o lançamento tiver `referencia.tipo` igual a `PEDIDO` ou `RECARGA`,
  a descrição DEVE ser um link para `/pedidos/{id}` ou `/carteira/recargas/{id}`. _(opcional)_
- **RF25** (HU05) — QUANDO o usuário clicar em "Exportar CSV", o app DEVE pedir
  `GET /v1/carteira/lancamentos.csv` com os mesmos filtros de tipo e período, salvar o arquivo
  como `extrato-{AAAA-MM-DD de hoje em America/Sao_Paulo}.csv` e mostrar o toast "Exportação
  gerada"; ENQUANTO a exportação estiver em andamento, o botão DEVE ficar desabilitado com
  "Gerando…". [RF-CAR-06] _(evento/estado)_
- **RF26** (HU05) — SE a exportação responder `CARTEIRA_EXPORTACAO_GRANDE_DEMAIS`, ENTÃO o app
  DEVE exibir o `detail` da API com a dica "Diminua o período e tente de novo." _(indesejado)_
- **RF27** (HU05) — SE o extrato não tiver lançamentos, ENTÃO o app DEVE exibir "Nenhuma
  movimentação ainda"; com filtros sem resultado, "Nenhuma movimentação encontrada" com
  "Limpar filtros". _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01 (tempo real)** — QUANDO a API publicar `carteira.atualizada`, o saldo do cabeçalho
  e o status da recarga DEVEM refletir a mudança em até 2 s; medido no e2e integrado como
  `horário em que "Recarga confirmada" aparece − confirmadaEm` ≤ 2 000 ms, na mesma máquina
  (RNF-03 do produto aplicado à carteira).
- **RNF02 (acessibilidade)** — `/carteira/recarga` e `/carteira/recargas/:idRecarga` sem
  violações do `@axe-core/playwright` nas regras `wcag2a`, `wcag2aa`, `wcag21aa` e
  `wcag22aa` (RNF-14 do produto); QR Code com `alt` "QR Code do Pix de {valor}"; valores
  sugeridos num grupo de opções com rótulo; mudança de status anunciada por
  `aria-live="polite"`; contagem com `role="timer"`; sinal do valor no extrato escrito, não só
  por cor.
- **RNF03 (desempenho)** — Cada página desta spec é carregada sob demanda (`lazy`); a página
  da carteira faz no máximo 3 consultas (`GET /v1/carteira`, lançamentos com `tamanho=5`,
  recargas com `tamanho=5`); o CSV é baixado como `Blob` sem passar pelo cache do TanStack
  Query.
- **RNF04 (segurança)** — O Pix Copia e Cola não vai para `console`, URL, título da página
  nem log; o QR Code é exibido como imagem `data:image/png;base64` (a CSP do app permite
  `img-src data:`); `linkPagamento` abre com `target="_blank" rel="noopener noreferrer"` e
  só se começar com `https://`; `termos.url` é aberta da mesma forma (skill `seguranca`).
- **RNF05 (qualidade)** — Cobertura Vitest ≥ 80% nos arquivos desta spec (RNF-12 do
  produto); `pnpm check`, `pnpm test:e2e` e `pnpm test:e2e:integrado` verdes.

## Design técnico

### Rotas do app

| Caminho | Título | Perfis (001, DP-08) | Página |
|---|---|---|---|
| `/carteira` | Carteira | `ADMIN`, `FINANCEIRO` | `carteira/paginas/pagina-carteira.tsx` |
| `/carteira/recarga` | Adicionar saldo | `ADMIN`, `FINANCEIRO` | `carteira/paginas/pagina-recarga.tsx` |
| `/carteira/recargas` | Recargas (nova) | `ADMIN`, `FINANCEIRO` | `carteira/paginas/pagina-recargas.tsx` |
| `/carteira/recargas/:idRecarga` | Detalhe da recarga (nova) | `ADMIN`, `FINANCEIRO` | `carteira/paginas/pagina-detalhe-recarga.tsx` |
| `/carteira/extrato` | Extrato | `ADMIN`, `FINANCEIRO` | `carteira/paginas/pagina-extrato.tsx` |

O menu da 001 não muda (seção Financeiro: "Carteira", "Adicionar saldo", "Extrato"); as duas
rotas novas são abertas pela página da carteira, pelo fim da recarga e pela notificação. A
trilha do detalhe usa "Recarga de {valor}".

### Rotas consumidas (API)

| Rota | Permissão da API | Uso |
|---|---|---|
| `GET /v1/carteira` | `carteira:ler-saldo` | Saldos, Termos (`versaoAtual`, `url`, `aceitos`), limites de recarga |
| `POST /v1/carteira/termos/aceitar` | `carteira:recarregar` | Aceite dos Termos |
| `GET /v1/carteira/lancamentos` | `carteira:ler-extrato` | Extrato e movimentações recentes |
| `GET /v1/carteira/lancamentos.csv` | `carteira:ler-extrato` | Exportar CSV |
| `POST /v1/recargas` | `carteira:recarregar`, conta verificada, `Idempotency-Key` | Gerar Pix |
| `GET /v1/recargas` | `carteira:ler-extrato` | Histórico e recargas recentes |
| `GET /v1/recargas/{id}` | `carteira:ler-extrato` | Detalhe |
| `POST /v1/recargas/{id}/simular-pagamento` | `carteira:recarregar` | Simular (só com `simulavel: true`) |
| `GET /v1/eventos` (SSE, da 001) | `organizacao:ler` | `carteira.atualizada`, `notificacao.criada` |

Tipos (`Carteira`, `Lancamento`, `Recarga`, enums `StatusRecarga`, `TipoLancamento`),
esquemas Zod e hooks vêm **só** do Orval (`pnpm api:gerar`). As telas usam "o hook gerado
de `GET /v1/recargas/{id}`" etc.; chaves de consulta só pelas funções `get...QueryKey`
geradas.

### Telas e componentes (`src/compartilhado/ui`)

**Carteira (`/carteira`)** — `CabecalhoPagina` ("Carteira", "Saldo pré-pago usado nas
compras de números e landings.", ações `Botao` "Adicionar saldo" e "Ver extrato"), dois
`CartaoMetrica` (disponível e reservado), `Aviso` dos Termos (RF03) e o texto do RF01,
`Cartao` "Movimentações recentes" com `TabelaDados` compacta (Data, Descrição, Valor),
`Cartao` "Recargas recentes" com `TabelaDados` compacta (Criada em, Valor, `SeloStatus`,
ação "Continuar pagamento"), `Esqueleto`, `EstadoVazio`, `Aviso` de erro.

**Adicionar saldo (`/carteira/recarga`)** — `CabecalhoPagina` ("Adicionar saldo", "Escolha
o valor da recarga. O pagamento é por Pix."), `Stepper` com "Termos de Uso" e "Valor" (o
primeiro passo só aparece enquanto `aceitos` for `false`), `Cartao` dos Termos com `Caixa` e
`Botao` "Aceitar e continuar"; `Cartao` "Valor da recarga" com `Segmentado` (R$ 50, R$ 100,
R$ 200, R$ 500), `CampoFormulario` + `EntradaDinheiro` "Ou informe outro valor",
`ResumoValores` (Valor da recarga, Saldo atual, Saldo após o pagamento), `Botao` `destaque`
"Gerar Pix", `ConfirmacaoAcao`, `Aviso` de erro com `rastreio`.

**Detalhe da recarga (`/carteira/recargas/:idRecarga`)** — `CabecalhoPagina` ("Recarga de
{valor}", `SeloStatus`, ação "Voltar"), `Cartao` "Pague com Pix" com a imagem do QR Code,
`CaixaCodigo` + `BotaoCopiar` do Copia e Cola, `Botao` "Abrir link de pagamento", contagem
com `BarraProgresso` (30 min), texto "Escaneie o QR Code ou use o Pix Copia e Cola.", `Botao`
"Simular pagamento recebido" (RF14), `Aviso` de situação (RF15 a RF17), `Cartao` "Dados da
recarga" com `ListaChaveValor` (Valor, Criada em, Confirmada em, Identificador),
`EstadoVazio` para não encontrada.

**Recargas (`/carteira/recargas`)** — `CabecalhoPagina` ("Recargas", "Histórico das
recargas por Pix.", ação "Adicionar saldo"), `Cartao` com `BarraFiltros` (`SeletorDropdown`
de status), `TabelaDados`, `Paginacao`, `EstadoVazio`.

**Extrato (`/carteira/extrato`)** — `CabecalhoPagina` ("Extrato", "Todas as movimentações da
carteira.", ação `Botao` "Exportar CSV"), `Cartao` com `BarraFiltros` (`SeletorDropdown`
múltiplo de tipo, dois `Entrada` `type="date"`), `TabelaDados` (colunas do RF22, valores
alinhados à direita em fonte tabular), `Paginacao`, `EstadoVazio`, `exibirToast`.

### Domínio, hooks e cliente HTTP

- `src/compartilhado/dominio/status-recarga.ts` — `StatusRecarga → { rotulo, tom, pulsar? }`:
  `PENDENTE` "Aguardando pagamento" (alerta, pulsar), `CONFIRMADA` "Confirmada" (sucesso),
  `EXPIRADA` "Expirada" (neutro), `FALHOU` "Falhou" (perigo), `EM_ANALISE` "Em análise"
  (info), com `satisfies Record` com chave `StatusRecarga`. Fica em `compartilhado` porque a spec
  008 (painel da plataforma) também usa.
- `src/compartilhado/dominio/tipo-lancamento.ts` — `TipoLancamento → { rotulo, tom }`:
  `CREDITO` "Recarga", `RESERVA` "Reserva", `CAPTURA` "Cobrança", `LIBERACAO` "Liberação",
  `ESTORNO` "Estorno", `AJUSTE` "Ajuste", com `satisfies`.
- `src/funcionalidades/carteira/esquemas/esquema-recarga.ts` — Zod do valor em centavos com
  mínimo e máximo recebidos da API (função que monta o esquema a partir de `recarga`).
- `src/funcionalidades/carteira/hooks/` — `use-aceitar-termos`, `use-criar-recarga`
  (mutação + `useChaveIdempotencia` + navegação), `use-simular-pagamento`,
  `use-exportar-extrato` (chama a função gerada do CSV, recebe `Blob`, cria o arquivo com
  `URL.createObjectURL` e um link temporário, revoga a URL depois), `use-filtros-extrato` e
  `use-filtros-recargas` (sobre `useFiltrosUrl`).
- Contagem: `useContagemRegressiva(expiraEm)` da spec 003.
- `src/compartilhado/api/cliente-http.ts` — evolução compatível: quando o `Content-Type` da
  resposta não for `application/json` (nem `application/problem+json`), devolve
  `resposta.blob()`; respostas JSON e `204` continuam iguais; o `Accept` só é posto como
  `application/json` quando a chamada não informar outro. Erros continuam virando `ErroApi`.
  (ADR-005)

### Tempo real

Acrescentar `'/v1/recargas'` à lista de `carteira.atualizada` em `RECURSOS_POR_EVENTO`
(`src/app/tempo-real/use-eventos-tempo-real.ts`), que fica
`'carteira.atualizada': ['/v1/carteira', '/v1/recargas']`. O prefixo `/v1/carteira` já cobre
`/v1/carteira/lancamentos`. `notificacao.criada` continua com o sino (spec 003).

### Contratos (API / dados)

Recarga simulada (spec 004 da API):

```http
POST /v1/recargas
Idempotency-Key: 0193a3f2-2222-7000-8000-000000000001
{ "valorCentavos": 5000 }
→ 201 { "id": "…", "status": "PENDENTE", "valorCentavos": 5000,
        "pix": { "copiaECola": "PIX-SIMULADO-{id}", "qrCodeBase64": null, "linkPagamento": null },
        "expiraEm": "2026-12-03T13:30:00Z", "confirmadaEm": null, "criadoEm": "…", "simulavel": true }

POST /v1/recargas/{id}/simular-pagamento   → 202
SSE carteira.atualizada { saldoDisponivelCentavos, saldoReservadoCentavos }
GET /v1/recargas/{id}                       → status CONFIRMADA, confirmadaEm preenchido
```

Extrato e CSV:

```http
GET /v1/carteira/lancamentos?tipo=CREDITO,AJUSTE&de=2026-11-01&ate=2026-11-30&pagina=1&tamanho=20
GET /v1/carteira/lancamentos.csv?tipo=CREDITO,AJUSTE&de=2026-11-01&ate=2026-11-30   → 200 text/csv
```

Erros tratados nesta spec: `CARTEIRA_TERMOS_NAO_ACEITOS` (422),
`CARTEIRA_TERMOS_VERSAO_DESATUALIZADA` (422), `CARTEIRA_RECARGA_FORA_DO_LIMITE` (400),
`CARTEIRA_EXPORTACAO_GRANDE_DEMAIS` (422), `PAGAMENTO_COBRANCA_INDISPONIVEL` (502),
`PAGAMENTO_RECARGA_NAO_ENCONTRADA` (404), `PAGAMENTO_SIMULACAO_INDISPONIVEL` (404),
`PAGAMENTO_RECARGA_NAO_PENDENTE` (409), `IDENTIDADE_EMAIL_NAO_CONFIRMADO` e
`IDENTIDADE_CADASTRO_INCOMPLETO` (403), `IDEMPOTENCIA_*` e `LIMITE_REQUISICOES_EXCEDIDO`
(tratamento global da 001).

### Integrações externas

Nenhuma direta: o app fala só com a API. No local e nos testes, a API usa
`PAGAMENTOS_ADAPTADOR=simulado`; o Mercado Pago nunca é chamado pelos testes desta spec.

### Testes de ponta a ponta integrados (`e2e/integrado/carteira/`)

Usam a infraestrutura da 002 (`criarContaDeTeste()`, stub do Turnstile, Mailpit) e o apoio
`adicionarSaldoSimulado` da 003.

- `recarga.spec.ts` — conta nova (Admin da própria organização); `/carteira/recarga` mostra
  os Termos; aceita; escolhe R$ 50; confirma; o detalhe mostra `PIX-SIMULADO-` e "Pix
  simulado"; clica em "Simular pagamento recebido"; "Recarga confirmada" aparece sem
  recarregar, com a medida do RNF01; o saldo do cabeçalho vira R$ 50,00; axe em
  `/carteira/recarga` e no detalhe.
- `extrato.spec.ts` — conta nova com `adicionarSaldoSimulado(conta, 5000)`; `/carteira/extrato`
  mostra uma linha "Recarga" de +R$ 50,00; filtro de tipo `AJUSTE` mostra "Nenhuma
  movimentação encontrada"; "Exportar CSV" dispara um download chamado
  `extrato-{hoje}.csv` cujo conteúdo começa com o BOM e o cabeçalho
  `data;tipo;descricao;valor;saldo_disponivel;saldo_reservado;referencia_tipo;referencia_id`.

## Dependências

- Spec 001 do app (casca, catálogo, SSE, saldo no cabeçalho, `useChaveIdempotencia`,
  `useFiltrosUrl`), spec 002 do app (cliente Orval real, Playwright integrado) e spec 003 do
  app (`useContagemRegressiva`, `adicionarSaldoSimulado`).
- Specs da API: 003 (permissões, SSE, notificações) e 004 (carteira, Termos, recargas,
  extrato, CSV, adaptador simulado).
- Spec 008 do app reutiliza `status-recarga.ts` e `tipo-lancamento.ts`.

## Decisões técnicas (ADRs)

### ADR-001 — Recarga em páginas com endereço, não em modal (atende: RF05, RF09, RF12)
- **Contexto:** o protótipo faz a recarga num modal. O Pix vale 30 min; o usuário pode fechar
  a aba, abrir o app no celular para pagar ou chegar pela notificação.
- **Decisão:** `/carteira/recarga` cria; `/carteira/recargas/:idRecarga` acompanha. Os textos
  e a ordem do protótipo são mantidos.
- **Motivo:** um Pix pendente precisa de endereço para ser retomado ("Continuar pagamento") e
  a 001 já reservou `/carteira/recarga` no menu. Descartado: modal (perde o Pix ao fechar) e
  modal com rota (mais complexo sem ganho).
- **Consequências:** duas rotas novas além das reservadas pela 001.

### ADR-002 — Termos como primeiro passo da recarga (atende: RF05 a RF07)
- **Contexto:** a API recusa a recarga com `CARTEIRA_TERMOS_NAO_ACEITOS` e expõe a versão em
  `GET /v1/carteira`; o RF-CAR-07 exige informar antes da primeira recarga.
- **Decisão:** a página de recarga mostra o passo dos Termos enquanto `aceitos` for `false`;
  nova versão volta ao passo. O texto completo fica na `url` da API, aberta em nova aba.
- **Motivo:** o aceite acontece no momento em que importa e a regra fica com a API.
  Descartado: aceite no cadastro (a API decide por versão e por organização) e modal
  bloqueante na carteira (interrompe quem só quer ver o extrato).
- **Consequências:** o Financeiro também aceita, pois tem `carteira:recarregar`.

### ADR-003 — "Simular pagamento" decidido só pelo campo `simulavel` (atende: RF14)
- **Contexto:** o protótipo tem "Simular pagamento recebido"; em produção esse botão não pode
  existir. A API diz em cada recarga se ela é simulável (adaptador simulado).
- **Decisão:** o botão aparece só com `simulavel: true`; o app não tem variável de ambiente
  para isso.
- **Motivo:** uma fonte de verdade, na API, sem risco de um build do app ligar a simulação.
  Descartado: `VITE_PAGAMENTO_SIMULADO` (variável pública, pode divergir da API) e esconder
  por `import.meta.env.DEV` (o e2e integrado roda o build de produção).
- **Consequências:** teste garante que com `simulavel: false` o botão não está no DOM.

### ADR-004 — Expiração do Pix pelo relógio, com uma releitura (atende: RF16)
- **Contexto:** a API marca `EXPIRADA` numa varredura a cada 120 s e não publica evento SSE
  nessa mudança (`carteira.atualizada` sai só quando há lançamento). Consulta periódica é
  proibida pela skill `consumo-api`.
- **Decisão:** quando `useContagemRegressiva(expiraEm)` termina com a recarga `PENDENTE`, o
  app relê a recarga uma vez e já mostra "Este Pix expirou" pelo relógio, mesmo que a API
  ainda diga `PENDENTE`.
- **Motivo:** o usuário não fica olhando um Pix vencido. Descartado: `refetchInterval` e
  esconder a mudança até o usuário recarregar a página.
- **Consequências:** um pagamento feito depois do prazo ainda é creditado pela API (RF25 da
  API) e chega pelo SSE: a tela passa a "Recarga confirmada" normalmente.

### ADR-005 — CSV pelo cliente gerado com resposta `Blob` (atende: RF25)
- **Contexto:** o `cliente-http.ts` da 001 sempre faz `JSON.parse` do corpo; a rota do CSV
  responde `text/csv`. Chamada HTTP à mão é proibida (CLAUDE.md do app).
- **Decisão:** evoluir o `cliente-http.ts` para devolver `Blob` quando o `Content-Type` não
  for JSON, e baixar pelo hook gerado de `GET /v1/carteira/lancamentos.csv`.
- **Motivo:** a sessão por cookie, o `ErroApi` e o rastreio continuam iguais para o CSV.
  Descartado: link `a href` direto na API (perde o Problem Details e o toast de erro) e `fetch`
  à mão (proibido).
- **Consequências:** o OpenAPI da API precisa declarar a resposta como `string` `binary`
  para o Orval tipar como `Blob` (lacuna 3); teste do cliente cobre JSON, `204`, CSV e erro.

### ADR-006 — Recarga com confirmação mesmo sem débito imediato (atende: RF09)
- **Contexto:** gerar o Pix não tira dinheiro da carteira, mas cria uma cobrança e exige
  `Idempotency-Key`; a convenção do app gera a chave ao abrir a `ConfirmacaoAcao`.
- **Decisão:** "Gerar Pix" abre a confirmação com o valor e o aviso do RF-CAR-07.
- **Motivo:** mantém o ciclo de vida único da chave de idempotência e reforça a regra de não
  devolução. Descartado: chave gerada no envio do formulário (segundo padrão de idempotência
  no app).
- **Consequências:** um clique a mais na recarga.

### ADR-007 — Atualização das recargas pelo evento da carteira (atende: RF04, RF15)
- **Contexto:** `carteira.atualizada` traz só os saldos, sem o id da recarga.
- **Decisão:** o evento invalida `/v1/carteira` e `/v1/recargas` inteiros.
- **Motivo:** usa o contrato existente; as consultas de recarga abertas são poucas.
  Descartado: inferir a recarga pelo valor do saldo (frágil) e pedir evento novo agora.
- **Consequências:** uma releitura extra de recargas a cada movimento da carteira (inclusive
  reservas de pedidos); lacuna registrada.

### ADR-008 — Regras e componentes compartilhados extraídos na execução (atende: RF12, RF23, RF25)
- **Decisão:** `erroDoPeriodo` (limite de 366 dias) passa de pedidos para `compartilhado/utilitarios/datas.ts` e vale para pedidos e extrato. `CaixaCodigo` ganha a opção `compacto` para o Pix Copia e Cola. `SeloStatusRecarga` fica em `compartilhado/ui`, como o `SeloStatusPedido`. `baixarArquivo` e `urlExternaSegura` viram utilitários compartilhados.
- **Motivo:** a API aplica o mesmo limite de período nas duas listas, e uma regra só evita cópias que divergem. O painel da Cronn (spec 008) também mostra recargas, e outras telas vão baixar arquivos e abrir links externos.

### ADR-009 — CSV pela função gerada dentro de uma mutação (atende: RF25, RNF03)
- **Decisão:** a exportação usa `useMutation` com a função gerada `exportarExtratoCsv` e `Accept: text/csv`. O `cliente-http.ts` devolve `Blob` quando o `Content-Type` não é JSON, e o hook confere em tempo de execução que recebeu um `Blob`. O resultado não fica no cache (`gcTime: 0`).
- **Motivo:** exportar é uma ação do usuário, não uma leitura, e o OpenAPI ainda tipa a resposta como `void` (lacuna 3). Esta ADR detalha a ADR-005.

### ADR-010 — Ajustes ao contrato real da API (atende: RF01, RF09, RF14, RF20)
- **Decisão:** os nomes seguem o OpenAPI: `CarteiraResumo`, `RecargaStatus` e `LancamentoTipo`. `Recarga.pix` e `Recarga.expiraEm` são tratados como anuláveis, e uma recarga pendente sem Pix mostra um aviso informativo. `simular-pagamento` envia `{}`, porque a API exige corpo JSON. `Idempotency-Key` vai pelas opções da requisição, porque o OpenAPI não declara o cabeçalho. O filtro de status das recargas é de escolha única, porque a API filtra um status por vez. O link dos Termos aceita `http` e `https` (no ambiente local é `http`); o `linkPagamento` exige `https`.
- **Motivo:** o contrato publicado vale sobre o texto da spec.

### ADR-011 — Detalhes de tela definidos na execução (atende: RF05 a RF08, RF12, RF16, RF17)
- **Decisão:**
  - os valores sugeridos aparecem só se couberem nos limites da API;
  - a caixa dos Termos fica presa à versão marcada, então uma versão nova chega desmarcada;
  - o indicador de passos aparece enquanto os Termos estão pendentes ou logo depois do aceite;
  - o valor é validado ao sair do campo e ao clicar em "Gerar Pix";
  - o selo do Pix vencido pelo relógio já mostra "Expirada";
  - "Nova recarga" aparece só com `carteira:recarregar`;
  - não há `use-filtros-extrato` nem `use-filtros-recargas`: as páginas usam `useFiltrosUrl` com esquemas Zod, como pedidos.
- **Motivo:** casos que a spec não definiu. Os textos e as regras seguem a API e o protótipo.

## Riscos e trade-offs

- Pagamento confirmado sem SSE (conexão caída) → a 001 reconecta e invalida tudo; a tela
  também relê ao voltar o foco (padrão do TanStack Query da 001).
- Download de CSV grande no navegador → a API limita a 50 000 linhas e responde
  `CARTEIRA_EXPORTACAO_GRANDE_DEMAIS` (RF26).
- QR Code base64 grande na resposta → exibido como imagem, nunca guardado fora do cache da
  consulta.
- Contagem pelo relógio local diferente do servidor → a API continua decidindo; ADR-004.
- Releitura de recargas a cada movimento da carteira → custo pequeno; some quando a API
  mandar o id no evento (lacuna 1).

### Lacunas do contrato da API

1. `carteira.atualizada` não traz o id da recarga, e a passagem para `EXPIRADA`, `FALHOU` ou
   `EM_ANALISE` não publica evento: invalidação ampla e expiração pelo relógio (ADR-004,
   ADR-007).
2. Não há rota para cancelar uma recarga `PENDENTE` (o usuário só espera expirar).
3. A spec 004 da API não diz como o OpenAPI descreve o corpo `text/csv`; o app precisa de
   `type: string, format: binary` para o Orval gerar `Blob` (ADR-005).

## Critérios de aceitação

- [x] (RF01) Vitest: com `saldoDisponivelCentavos: 18450` e `saldoReservadoCentavos: 1300`, a
  carteira DEVE mostrar "R$ 184,50", "R$ 13,00" e "O saldo não expira e não é devolvido em
  dinheiro."
- [x] (RF02) Vitest: DEVE listar 5 lançamentos e 5 recargas; uma `PENDENTE` com `expiraEm`
  futuro DEVE ter "Continuar pagamento" levando a `/carteira/recargas/{id}`.
- [x] (RF03) Vitest: com `termos.aceitos: false`, Admin vê o aviso dos Termos e "Adicionar
  saldo"; com sessão sem `carteira:recarregar`, nenhum dos dois aparece.
- [x] (RF04) Vitest: um `carteira.atualizada` na fonte de eventos falsa DEVE invalidar
  `/v1/carteira`, `/v1/carteira/lancamentos` e `/v1/recargas/{id}`.
- [x] (RF05) Vitest: com `aceitos: false`, a recarga DEVE mostrar o passo dos Termos com o
  link da `url` em nova aba (`rel="noopener noreferrer"`) e "Aceitar e continuar" desabilitado
  até marcar a caixa.
- [x] (RF06) Vitest: aceitar DEVE enviar `{ versao: "2026-11" }` (a `versaoAtual` do MSW) e
  mostrar o formulário de valor.
- [x] (RF07) Vitest: `CARTEIRA_TERMOS_VERSAO_DESATUALIZADA` DEVE mostrar o `detail` e voltar ao
  passo dos Termos com a versão nova.
- [x] (RF08) Vitest: escolher "R$ 100" DEVE preencher 10000 centavos; digitar R$ 5,00 DEVE
  mostrar "Informe um valor entre R$ 10,00 e R$ 2.000,00" e não chamar a API.
- [x] (RF09) Vitest: confirmar DEVE enviar `POST /v1/recargas { valorCentavos: 5000 }` com
  `Idempotency-Key`; após 502, "Tentar de novo" DEVE reutilizar a chave.
- [x] (RF10) Vitest: `201` DEVE navegar para `/carteira/recargas/{id}`.
- [x] (RF11) Vitest: `PAGAMENTO_COBRANCA_INDISPONIVEL` DEVE mostrar o `detail` e o `rastreio`;
  `IDENTIDADE_EMAIL_NAO_CONFIRMADO` DEVE mostrar o atalho para `/confirmar-email`.
- [x] (RF12) Vitest (relógio falso): recarga `PENDENTE` com `expiraEm` a 600 s DEVE mostrar o
  Copia e Cola com "Copiar", o QR Code com `alt` e "Expira em 10:00".
- [x] (RF13) Vitest: `qrCodeBase64: null` DEVE mostrar "QR Code indisponível. Use o Pix Copia e
  Cola."; `simulavel: true` DEVE mostrar o selo "Pix simulado (ambiente de teste)".
- [x] (RF14) Vitest: com `simulavel: false` o botão "Simular pagamento recebido" NÃO DEVE estar
  no DOM; com `true`, clicar DEVE chamar `POST /v1/recargas/{id}/simular-pagamento` e mostrar
  "Pagamento simulado. Aguardando a confirmação…".
- [x] (RF15) Vitest: após o SSE, o MSW devolvendo `CONFIRMADA` DEVE fazer a tela mostrar
  "Recarga confirmada. R$ 50,00 entrou no seu saldo." e "Ver extrato".
- [x] (RF15, RNF01) Playwright integrado (`recarga.spec.ts`): "Recarga confirmada" DEVE aparecer
  sem recarregar e `instante de exibição − confirmadaEm` DEVE ser ≤ 2 000 ms; o saldo do
  cabeçalho DEVE mostrar R$ 50,00.
- [x] (RF16) Vitest (relógio falso): ao chegar a zero, DEVE haver uma única nova chamada a
  `GET /v1/recargas/{id}` e o texto "Este Pix expirou. Gere uma nova recarga." sem o Copia e
  Cola.
- [x] (RF17) Vitest: `FALHOU` e `EM_ANALISE` DEVEM mostrar seus textos.
- [x] (RF18) Vitest: `PAGAMENTO_RECARGA_NAO_PENDENTE` DEVE mostrar o `detail` e reler a recarga.
- [x] (RF19) Vitest: 404 DEVE mostrar "Recarga não encontrada" e "Voltar para a carteira".
- [x] (RF20) Vitest: filtro "Aguardando pagamento" DEVE pôr `status=PENDENTE` na URL e na chamada.
- [x] (RF21) Vitest: lista vazia sem filtro DEVE mostrar "Nenhuma recarga ainda" e "Adicionar
  saldo".
- [x] (RF22) Vitest: lançamento `CAPTURA` com `efeitoDisponivelCentavos: 0` e
  `efeitoReservadoCentavos: -1300` DEVE mostrar Valor "R$ 0,00" e Reservado "− R$ 13,00";
  `CREDITO` de 5000 DEVE mostrar "+ R$ 50,00".
- [x] (RF23) Vitest: escolher "Recarga" e "Ajuste" DEVE pôr `tipo=CREDITO,AJUSTE` na URL e na
  chamada; `de` depois de `ate` DEVE mostrar erro e não chamar a API.
- [x] (RF24) Vitest: referência `PEDIDO` DEVE ligar a `/pedidos/{id}`; `RECARGA` a
  `/carteira/recargas/{id}`; outro tipo DEVE ser texto simples.
- [x] (RF25) Vitest: "Exportar CSV" DEVE chamar a rota do CSV com os filtros atuais, criar um
  link de download `extrato-2026-12-03.csv` (data falsa) e mostrar "Exportação gerada".
  Playwright integrado (`extrato.spec.ts`): o download DEVE ter esse nome e o cabeçalho da API.
- [x] (RF25) Vitest do `cliente-http`: resposta `text/csv` DEVE virar `Blob`; JSON e `204`
  DEVEM continuar como antes; Problem Details DEVE virar `ErroApi`.
- [x] (RF26) Vitest: `CARTEIRA_EXPORTACAO_GRANDE_DEMAIS` DEVE mostrar o `detail` e "Diminua o
  período e tente de novo."
- [x] (RF27) Playwright integrado (`extrato.spec.ts`): filtro `AJUSTE` numa conta só com recarga
  DEVE mostrar "Nenhuma movimentação encontrada".
- [x] (RNF02) Playwright integrado: axe sem violações `wcag2a/2aa/21aa/22aa` em
  `/carteira/recarga` e `/carteira/recargas/:idRecarga`.
- [x] (RNF03) `pnpm build` DEVE gerar um pedaço separado para cada página desta spec.
- [x] (RNF04) Vitest: `linkPagamento` que não começa com `https://` NÃO DEVE virar link; nenhum
  `console` recebe o Copia e Cola.
- [x] (RNF05) `pnpm check` verde com cobertura ≥ 80%; `pnpm test:e2e` e `pnpm test:e2e:integrado`
  verdes.

## Plano de implementação

1. Conferir no cliente gerado (`pnpm api:gerar`) os nomes de `Carteira`, `Lancamento`,
   `Recarga`, enums e o tipo da resposta do CSV; registrar diferenças da spec 004 da API.
2. Evoluir `cliente-http.ts` para `Blob` em resposta não JSON, com testes.
3. Domínio: `status-recarga.ts` e `tipo-lancamento.ts`, com testes.
4. Acrescentar `/v1/recargas` a `carteira.atualizada` no mapa do SSE, com teste.
5. Página de recarga: Termos, valores, esquema com limites da API, confirmação, erros; testes.
6. Página de detalhe: Pix, contagem, simulação, estados finais, SSE; testes.
7. Página de recargas: filtros, tabela, paginação; testes.
8. Página de extrato: filtros, tabela, links de referência, exportação CSV; testes.
9. Página da carteira: cartões, Termos, recentes; testes.
10. Remover as `PaginaEmConstrucao` dessas rotas e registrar as duas rotas novas.
11. e2e integrado: `recarga.spec.ts` e `extrato.spec.ts`.
12. `pnpm check`, `pnpm test:e2e`, `pnpm test:e2e:integrado`; conferência visual contra o
    protótipo (Carteira, modal de saldo, Histórico financeiro).

## Skills relacionadas

- `.agents/skills/arquitetura/` — pasta `carteira`, domínio compartilhado, rotas `lazy`.
- `.agents/skills/componentes-design/` — `TabelaDados`, `Stepper`, `Segmentado`,
  `EntradaDinheiro`, `CaixaCodigo`, acessibilidade.
- `.agents/skills/consumo-api/` — hooks gerados, mutator, invalidação por SSE, idempotência.
- `.agents/skills/formularios-erros/` — valor com limites, confirmação de dinheiro, erros
  por código.
- `.agents/skills/seguranca/` — links externos, Copia e Cola fora de log, CSP de imagem.
- `.agents/skills/convencoes/` — dinheiro em centavos, datas, nomes.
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
