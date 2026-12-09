# Spec 007 — Landings de verificação

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), da spec 008 da API (`../wabazsms-api/.spec/specs/008-landings-verificacao.md`)
> e das skills de `.agents/skills/`. Escrita sem rodada de perguntas, a pedido do Gabriel
> (02/12/2026, 23h58: "não é para me perguntar nada"): as decisões que faltavam foram
> tomadas pela recomendação técnica mais simples e estão registradas como ADRs.

| Campo | Valor |
|-------|-------|
| ID | 007 |
| Slug | `landings` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-08 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Dar ao Admin e ao Operador uma forma guiada de montar, conferir e publicar por 24, 48 ou
72 horas uma landing institucional da empresa, paga com o saldo da carteira, para apoiar a
verificação da empresa pela Meta (HU06 do PRD; RF-LP-01 a RF-LP-09). O cliente vê o preço
antes de pagar, sabe que a landing não garante a aprovação e acompanha o vencimento.

## Contexto

A spec 008 da API entrega o módulo `landings`: rascunho com dados por seção, verificação de
slug, modelos visuais, textos legais padrão, imagens regravadas em WebP, prévia por token
temporário no domínio das landings, publicação e renovação cobradas da carteira na mesma
transação, vencimento, retirada pela plataforma e renderização no servidor em
`{slug}.lp.cronn.dev` (local `{slug}.lp.localhost:3333`, DP-14). O app só monta as telas.

A spec 001 do app reservou `/landings` e `/landings/nova` com "Em construção" e entregou o
catálogo de componentes. A spec 002 do app gera o cliente Orval e troca o contrato
provisório. A spec 003 do app cria `useContagemRegressiva`; a 004 cria os mapas de
lançamento usados no extrato que esta spec invalida. O protótipo
(`../wabazsms-docs/prototipo/`, rotas `/landing-pages`, `/landing-pages/nova`,
`/landing-pages/:id`, `/landing-pages/:id/editar`) traz a lista ("Landing Pages —
Páginas institucionais para apresentar sua empresa com consistência."), a criação em etapas
(Informações da empresa, de contato, institucionais, legais, Identidade visual, Publicação),
o aviso "não garante a aprovação pela Meta" e a prévia Desktop/Mobile.

## Escopo

**Dentro do escopo**

- Lista de landings da organização ativa com filtro de status, ações e estado vazio.
- Criação do rascunho (nome e slug opcional com verificação de disponibilidade).
- Edição guiada em seis etapas (`Stepper`), cada uma salvando só a sua seção.
- Modelos visuais, cores e estilos vindos da API; textos legais padrão editáveis.
- Envio, miniatura e remoção de logotipo (1) e imagens da galeria (até 6).
- Prévia renderizada pela API num `iframe`, com alternância Desktop/Mobile e "Abrir em nova
  aba".
- Publicação por 24, 48 ou 72 h com preço da API, aviso de que não garante aprovação,
  confirmação de dinheiro e `Idempotency-Key`.
- Detalhe da landing: status, endereço público, vencimento com contagem regressiva,
  janela de renovação, histórico de publicações pagas.
- Renovação (DP-05) e exclusão (rascunho ou vencida).
- Mudanças na CSP do nginx para o `iframe` da prévia e as miniaturas.

**Fora do escopo**

- Domínio próprio do cliente (PRD, Fora do escopo).
- Gerador de Links do protótipo (DP-09).
- Prévia ao vivo montada no app enquanto o cliente digita (ADR-002).
- "Retirar do ar" pelo cliente antes do vencimento: a API não oferece a rota; só a
  plataforma retira (spec 008 do app). Registrado como lacuna.
- Edição, upload, publicação ou renovação de landing `RETIRADA` ou `APAGADA` (RF08 da API).
- Mapa ilustrativo, contador de cliques e textos fictícios do protótipo.
- Reembolso de landing (o ajuste manual da plataforma cobre exceções).
- Evento SSE de landing (a API não publica; o aviso de vencimento chega pelo sino, spec 003).

## Histórias de usuário

- **HU01** — Como Admin ou Operador, quero montar a landing da minha empresa em etapas, com
  modelos prontos, para ter um site institucional sem precisar de designer.
- **HU02** — Como Admin ou Operador, quero ver a prévia exatamente como ela será publicada,
  para corrigir antes de pagar.
- **HU03** — Como Admin ou Operador, quero publicar por 24, 48 ou 72 horas vendo o preço e o
  saldo antes de confirmar, para não ter surpresa na carteira.
- **HU04** — Como Admin ou Operador, quero renovar a landing perto do vencimento ou logo
  depois, para a página continuar no ar durante a análise da Meta.
- **HU05** — Como Admin ou Operador, quero listar, abrir, copiar o endereço e excluir as
  landings da organização, para manter só o que uso.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Admin e Operador (`landings:gerenciar`) | Criam, editam, publicam, renovam e excluem landings. |
| Financeiro | Não vê a área (rota e menu ocultos; a API responde 403). |
| API `wabazsms-api` (spec 008) | Valida, cobra, renderiza a prévia e a página publicada. |
| Visitante da landing | Abre o endereço público (fora do app). |

## Requisitos Funcionais (EARS)

Lista

- **RF01** (HU05) — O app DEVE listar as landings da organização ativa por
  `GET /v1/landings`, paginadas no servidor, com as colunas Página, Endereço, Status, Vence
  em e Criada em, e filtro de status na URL. _(ubíquo)_
- **RF02** (HU05) — O app DEVE exibir o status por mapa único (`RASCUNHO` "Rascunho",
  `PUBLICADA` "Publicada", `VENCIDA` "Vencida", `RETIRADA` "Retirada", `APAGADA` "Apagada"),
  sempre com texto, nunca só com cor. _(ubíquo)_
- **RF03** (HU05) — O app DEVE oferecer, por linha, as ações Abrir, Editar (fora de
  `RETIRADA` e `APAGADA`), Copiar endereço (quando houver `url`) e Excluir (só `RASCUNHO` e
  `VENCIDA`). _(ubíquo)_
- **RF04** (HU05) — ENQUANTO a organização não tiver landing, o app DEVE exibir o estado
  vazio "Nenhuma landing page criada" com a ação "Criar nova landing page". _(estado)_
- **RF05** (HU03) — O app DEVE exibir, na lista, no detalhe e na publicação, o aviso "A
  landing não garante a aprovação pela Meta." (RF-LP-08). _(ubíquo)_

Criação

- **RF06** (HU01) — QUANDO o cliente informar o nome e, opcionalmente, um slug e sair do
  campo de slug, o app DEVE consultar `GET /v1/landings/verificar-slug` e mostrar se está
  disponível ou o motivo devolvido pela API. _(evento)_
- **RF07** (HU01) — QUANDO o cliente enviar a criação, o app DEVE chamar
  `POST /v1/landings` e, com sucesso, levar a `/landings/:idLanding/editar` na primeira
  etapa. _(evento)_
- **RF08** (HU01) — SE a API recusar a criação com `LANDING_LIMITE_ORGANIZACAO`,
  `LANDING_SLUG_INVALIDO` ou `LANDING_SLUG_INDISPONIVEL`, ENTÃO o app DEVE mostrar o
  `detail` da API no campo (slug) ou num `Aviso` (limite), sem perder o que foi digitado.
  _(indesejado)_

Edição em etapas

- **RF09** (HU01) — O app DEVE organizar a edição em seis etapas, nesta ordem: Empresa,
  Contato, Institucional, Legal, Identidade visual, Prévia e publicação, indicando a etapa
  atual, as concluídas e as pendentes. _(ubíquo)_
- **RF10** (HU01) — QUANDO o cliente escolher "Salvar e continuar" ou "Salvar rascunho"
  numa etapa, o app DEVE enviar só a seção daquela etapa em `PATCH /v1/landings/{id}` e
  atualizar o cache do detalhe com a resposta. _(evento)_
- **RF11** (HU01) — O app DEVE validar cada campo antes de enviar com os limites do esquema
  gerado pelo Orval (tamanhos, formatos, UF, cor `#RRGGBB`, até 8 serviços) e mostrar a
  mensagem em português no próprio campo; SE a API devolver `erros[]`, ENTÃO o app DEVE
  aplicar cada erro no campo correspondente. _(ubíquo/indesejado)_
- **RF12** (HU01) — ONDE `slugEditavel` for `true`, o app DEVE permitir editar o slug na
  etapa de publicação com a verificação do RF06; senão, DEVE exibi-lo só para leitura.
  _(opcional)_
- **RF13** (HU01) — O app DEVE oferecer os modelos visuais, cores sugeridas e estilos de
  `GET /v1/landings/modelos` na etapa Identidade visual. _(ubíquo)_
- **RF14** (HU01) — QUANDO o cliente escolher "Usar modelo" na etapa Legal, o app DEVE
  buscar `GET /v1/landings/{id}/textos-legais-padrao` e preencher os campos de Política de
  Privacidade e Termos de Uso, que continuam editáveis e só são gravados ao salvar; a etapa
  DEVE exibir "Os modelos são genéricos. Revise os textos com o seu jurídico antes de
  publicar." (RF-LP-07). _(evento)_
- **RF15** (HU01) — SE o cliente tentar sair da edição com alterações não salvas na etapa
  atual, ENTÃO o app DEVE exibir a `BarraSalvar` ("Você tem alterações não salvas.") com
  Descartar e Salvar. _(indesejado)_
- **RF16** (HU01) — ENQUANTO a landing estiver `RETIRADA` ou `APAGADA`, o app NÃO DEVE abrir
  a edição e DEVE levar ao detalhe. _(estado)_

Imagens

- **RF17** (HU01) — QUANDO o cliente escolher um arquivo de logotipo ou de galeria, o app
  DEVE recusar antes do envio arquivo que não seja JPEG, PNG ou WebP ou que passe de 5 MB
  (DP-22), com mensagem que diz o que fazer; senão, DEVE enviá-lo por
  `POST /v1/landings/{id}/imagens` em `multipart/form-data` com `arquivo` e `uso` (`LOGO` ou
  `GALERIA`). _(evento)_
- **RF18** (HU01) — O app DEVE exibir as imagens da landing como miniaturas lidas de
  `GET /v1/landings/{id}/imagens/{imagemId}/conteudo`, com texto alternativo, e permitir
  removê-las por `DELETE /v1/landings/{id}/imagens/{imagemId}`. _(ubíquo)_
- **RF19** (HU01) — ENQUANTO a landing tiver 6 imagens de galeria, o app DEVE desabilitar o
  envio de nova imagem de galeria; o envio de logotipo DEVE substituir o anterior.
  _(estado)_
- **RF20** (HU01) — SE a API recusar a imagem (`LANDING_IMAGEM_TIPO_INVALIDO`,
  `LANDING_IMAGEM_GRANDE_DEMAIS`, `LANDING_IMAGEM_DIMENSOES_INVALIDAS`,
  `LANDING_IMAGEM_CORROMPIDA`, `LANDING_IMAGEM_LIMITE`, `LANDING_ARMAZENAMENTO_INDISPONIVEL`),
  ENTÃO o app DEVE mostrar o `detail` da API junto do campo de imagem. _(indesejado)_

Prévia

- **RF21** (HU02) — QUANDO o cliente abrir a etapa Prévia e publicação ou escolher
  "Atualizar prévia", o app DEVE salvar a etapa pendente, pedir `POST /v1/landings/{id}/previa`
  e exibir a `url` devolvida num `iframe` com título acessível. _(evento)_
- **RF22** (HU02) — O app DEVE permitir alternar a largura da prévia entre Desktop e Mobile e
  abrir a prévia em nova aba (`noopener noreferrer`). _(ubíquo)_
- **RF23** (HU02) — QUANDO a prévia passar de `expiraEm`, o app DEVE pedir uma prévia nova
  ao ser exibida de novo, sem reutilizar a URL vencida. _(evento)_
- **RF24** (HU01, HU03) — O app DEVE listar na etapa de publicação as `pendencias` devolvidas
  pela API, cada uma com link para a etapa do campo, e desabilitar "Publicar" ENQUANTO houver
  pendência. _(estado)_

Publicação e renovação

- **RF25** (HU03) — QUANDO o cliente escolher "Publicar landing page", o app DEVE abrir o
  modal de prazo com as opções de `GET /v1/landings/precos` (24, 48 e 72 h com o valor da
  API), o `ResumoValores` (prazo, valor, saldo disponível atual de `GET /v1/carteira`, saldo
  após) e o aviso do RF05 com a confirmação obrigatória "Entendi que a landing não garante a
  aprovação pela Meta". _(evento)_
- **RF26** (HU03) — QUANDO o cliente confirmar na `ConfirmacaoAcao`, o app DEVE chamar
  `POST /v1/landings/{id}/publicar` com `{ prazoHoras, cienteSemGarantia: true }` e a
  `Idempotency-Key` gerada ao abrir a confirmação, reutilizada em nova tentativa da mesma
  intenção. _(evento)_
- **RF27** (HU03) — QUANDO a publicação ou a renovação der certo, o app DEVE invalidar a
  lista e o detalhe de landings, o saldo (`GET /v1/carteira`) e o extrato
  (`GET /v1/carteira/lancamentos`), exibir o toast "Landing page publicada" (ou "Landing page
  renovada") e levar ao detalhe. _(evento)_
- **RF28** (HU03) — SE a API responder `LANDING_INCOMPLETA`, ENTÃO o app DEVE fechar a
  confirmação e listar os campos de `erros[]` com link para a etapa de cada um; SE responder
  `CARTEIRA_SALDO_INSUFICIENTE`, ENTÃO DEVE mostrar quanto falta (`faltaCentavos`) e o atalho
  "Adicionar saldo" para quem tem `carteira:recarregar` (senão "Peça a um Admin ou ao
  Financeiro para recarregar."); SE responder `LANDING_PRECO_INDISPONIVEL`,
  `LANDING_JA_PUBLICADA` ou `LANDING_AVISO_NAO_CONFIRMADO`, ENTÃO DEVE mostrar o `detail`
  num `Aviso` com o código de rastreio. _(indesejado)_
- **RF29** (HU04) — ONDE a landing estiver `PUBLICADA`, ou `VENCIDA` com agora antes de
  `renovavelAte`, o app DEVE oferecer "Renovar", com o mesmo modal de prazo e preço do RF25
  (sem a confirmação de aviso, que a rota não exige), chamando
  `POST /v1/landings/{id}/renovar` com `{ prazoHoras }` e `Idempotency-Key`. _(opcional)_
- **RF30** (HU04) — SE a API recusar a renovação com `LANDING_RENOVACAO_NAO_PERMITIDA` ou
  `LANDING_RENOVACAO_FORA_DO_PRAZO`, ENTÃO o app DEVE mostrar o `detail` e recarregar o
  detalhe. _(indesejado)_

Detalhe e exclusão

- **RF31** (HU04, HU05) — O app DEVE exibir no detalhe o status, o endereço público (link
  externo e copiar), a data de vencimento com contagem regressiva ENQUANTO `PUBLICADA`, a data
  limite de renovação quando `VENCIDA`, a primeira publicação e o histórico de
  `GET /v1/landings/{id}/publicacoes` (tipo, prazo, valor, vencimento antes e depois, data).
  _(ubíquo)_
- **RF32** (HU05) — ENQUANTO a landing estiver `RETIRADA`, o app DEVE exibir um `Aviso` de
  erro "Esta landing foi retirada do ar pela Cronn." seguido do motivo, quando a API
  devolver. _(estado)_
- **RF33** (HU05) — QUANDO o cliente confirmar a exclusão de uma landing `RASCUNHO` ou
  `VENCIDA`, o app DEVE chamar `DELETE /v1/landings/{id}`, invalidar a lista e voltar a
  `/landings`; SE a API responder `LANDING_NAO_PODE_EXCLUIR`, ENTÃO DEVE mostrar o `detail`.
  _(evento/indesejado)_
- **RF34** (HU05) — SE o detalhe responder `LANDING_NAO_ENCONTRADA` (404), ENTÃO o app DEVE
  exibir "Landing page não encontrada" com o caminho de volta a `/landings`. _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01 (acessibilidade)** — Lista, etapas e modal de publicação atendem WCAG 2.2 AA:
  `Stepper` com `aria-current="step"`; campos com rótulo, dica e erro ligados
  (`aria-describedby`, `aria-invalid`); `iframe` da prévia com `title="Prévia da landing"`;
  miniaturas com `alt`; `Modal` com foco preso e `Esc`; alvos de pelo menos 24 × 24 px;
  estado nunca só por cor. Verificado nos testes de componente por papel e nome acessível.
- **RNF02 (segurança)** — Nenhum texto do cliente é renderizado como HTML no app (nada de
  `dangerouslySetInnerHTML`); a prévia é a página da API num `iframe` de outra origem, sem
  `allow-same-origin` com o app e sem acesso ao cookie de sessão (ADR-011 do produto). Links
  para o endereço público e a prévia saem com `rel="noopener noreferrer"`.
- **RNF03 (segurança)** — A CSP do app permite `frame-src` só para a origem das landings
  (`LANDING_ORIGEM`) e `img-src` só para `'self'`, `data:` e a origem da API; nada de `*`.
- **RNF04 (dinheiro)** — 100% das chamadas de publicar e renovar saem com `Idempotency-Key`
  em formato UUID, a mesma em todas as tentativas de uma mesma confirmação (teste unitário).
- **RNF05 (desempenho)** — As páginas de landings são carregadas sob demanda (`lazy`); a
  lista é paginada no servidor (`tamanho` 20); nenhuma imagem é enviada sem passar pela
  pré-validação de 5 MB.
- **RNF06 (qualidade)** — Cobertura ≥ 80% nos arquivos desta funcionalidade
  (`src/funcionalidades/landings`).

## Design técnico

### Rotas do app

| Caminho | Título | Perfis | Página (`src/funcionalidades/landings/paginas/`) |
|---|---|---|---|
| `/landings` | Landing pages | ADMIN, OPERADOR | `pagina-landings.tsx` |
| `/landings/nova` | Nova landing page | ADMIN, OPERADOR | `pagina-nova-landing.tsx` |
| `/landings/:idLanding` | Landing page | ADMIN, OPERADOR | `pagina-landing.tsx` |
| `/landings/:idLanding/editar` | Editar landing page | ADMIN, OPERADOR | `pagina-editar-landing.tsx` |

As duas últimas são novas em relação à tabela da 001. Perfis pela regra `landings` de
`src/compartilhado/dominio/permissoes.ts` (já existe). Menu: seção "Ferramentas", item
"Landing pages" (já existe).

### Telas e componentes

| Tela | Componentes de `src/compartilhado/ui` |
|---|---|
| Lista | `CabecalhoPagina` (ação "Criar nova landing page"), `Aviso` (tom `info`, RF05), `Cartao`, `BarraFiltros` (status), `TabelaDados`, `SeloStatus`, `MenuAcoes`, `BotaoCopiar`, `EstadoVazio`, `ConfirmacaoAcao` (excluir), `Esqueleto` |
| Nova | `CabecalhoPagina`, `Cartao`, `CampoFormulario`, `Entrada`, `Botao`, `Aviso` |
| Editar | `CabecalhoPagina`, `Stepper`, `Cartao`, `CampoFormulario`, `Entrada`, `AreaTexto`, `Selecao` (segmento, UF), `Escolha` (modelo, estilo, cor), `Botao`, `BarraSalvar`, `Aviso`, `Carregando` |
| Imagens (etapa Identidade visual) | `CampoFormulario`, `Botao`, `Carregando`, `Aviso` (componente da funcionalidade `campo-imagem-landing.tsx` monta só a composição) |
| Prévia e publicação | `Segmentado` (Desktop/Mobile), `Botao`, `Aviso`, `ListaChaveValor` (endereço, status), lista de pendências com links, `Modal` (prazo), `Escolha` (24/48/72 h), `ResumoValores`, `Caixa`, `ConfirmacaoAcao` |
| Detalhe | `CabecalhoPagina` (ações Editar, Renovar, Excluir), `SeloStatus`, `ListaChaveValor`, `BotaoCopiar`, `Aviso`, `Cartao`, `TabelaDados` (publicações), `Modal`, `ConfirmacaoAcao`, `EstadoVazio` (404) |

O modal de prazo e preço é um componente da funcionalidade
(`componentes/modal-prazo-landing.tsx`), usado em publicar e renovar.

### Estrutura

```
src/funcionalidades/landings/
  rotas.tsx
  paginas/       pagina-landings, pagina-nova-landing, pagina-landing, pagina-editar-landing
  componentes/   etapa-empresa, etapa-contato, etapa-institucional, etapa-legal,
                 etapa-identidade-visual, etapa-previa-publicacao, campo-imagem-landing,
                 modal-prazo-landing, lista-pendencias
  hooks/         use-etapas-landing (etapa atual na URL, mapa campo → etapa),
                 use-previa-landing (pede e renova a URL da prévia)
  esquemas/      esquemas das seções derivados dos esquemas Zod gerados, com mensagens em pt-BR
src/compartilhado/dominio/status-landing.ts   mapa status → rótulo e tom
```

A etapa atual fica na URL (`?etapa=empresa|contato|institucional|legal|identidade|publicacao`),
para o link de cada pendência levar direto à etapa e o botão voltar funcionar. O mapa
campo → etapa usa o primeiro segmento do caminho do campo devolvido pela API
(`empresa.*`, `contato.*`, `institucional.*`, `legal.*`, `identidadeVisual.*`).

### Fluxos

1. **Criar:** nome (obrigatório) e slug (opcional) → ao sair do slug,
   `GET /v1/landings/verificar-slug?slug=` → enviar → `POST /v1/landings` → navega para
   `/landings/{id}/editar?etapa=empresa`.
2. **Editar:** detalhe pelo hook gerado de `GET /v1/landings/{id}`; cada etapa é um
   formulário próprio (React Hook Form + esquema da seção) iniciado com `dados.{secao}`;
   "Salvar e continuar" envia `PATCH` com só a seção (por exemplo `{ dados: { contato: {...} } }`) e avança;
   "Salvar rascunho" envia e fica. A resposta (`LandingResposta`) substitui o detalhe no cache.
3. **Imagens:** escolher arquivo → pré-validação (tipo pelo `type` do arquivo e tamanho) →
   envio por `FormData` pela função gerada → invalidar o detalhe (a resposta da API traz
   `imagens`). Ao enviar logotipo ou galeria, a etapa Identidade visual grava
   `logoImagemId`/`galeriaImagemIds` no `PATCH` da seção. Miniaturas: elemento `img` com
   `src = VITE_API_URL + /v1/landings/{id}/imagens/{imagemId}/conteudo` (o cookie de sessão é
   enviado porque app e API estão no mesmo site, `localhost` no local e `cronn.dev` em
   produção, ADR-003).
4. **Prévia:** ao entrar na etapa, salva o que estiver pendente, pede
   `POST /v1/landings/{id}/previa`, guarda `{ url, expiraEm }` em estado local (não no
   cache), mostra o `iframe` (largura 100% em Desktop, 390 px em Mobile). Ao voltar à etapa
   depois de `expiraEm`, pede outra.
5. **Publicar:** "Publicar landing page" → modal de prazo (preços e saldo) → `Caixa` do
   aviso → "Continuar" → `ConfirmacaoAcao` (abre e gera a `Idempotency-Key` com
   `useChaveIdempotencia`) → `POST /v1/landings/{id}/publicar` → sucesso: invalidações do
   RF27 e navega ao detalhe.
6. **Renovar e excluir:** no detalhe, mesmos componentes; renovar chama
   `POST /v1/landings/{id}/renovar`; excluir chama `DELETE /v1/landings/{id}`.

### Contratos (API / dados)

Tipos, esquemas Zod e hooks vêm do Orval (`pnpm api:gerar`), nunca escritos à mão.

**Rotas consumidas** (spec 008 da API; todas com sessão, organização ativa e permissão
`landings:gerenciar`; criar, enviar imagem, publicar e renovar também exigem e-mail
confirmado e cadastro completo)

| Rota | Uso no app |
|---|---|
| `GET /v1/landings?pagina&tamanho&status` | Lista (RF01) |
| `POST /v1/landings` | Criar rascunho `{ nome, slug? }` (RF07) |
| `GET /v1/landings/verificar-slug?slug=` | `{ disponivel, motivo }` (RF06, RF12) |
| `GET /v1/landings/modelos` | `{ modelos, cores, estilos }` (RF13) |
| `GET /v1/landings/precos` | `{ itens: [{ prazoHoras, precoCentavos }] }` (RF25, RF29) |
| `GET /v1/landings/{id}` | Detalhe `LandingResposta` (edição, detalhe) |
| `PATCH /v1/landings/{id}` | `{ nome?, slug?, dados?: { empresa?, contato?, institucional?, legal?, identidadeVisual? } }` (RF10) |
| `DELETE /v1/landings/{id}` | Excluir (RF33) |
| `GET /v1/landings/{id}/textos-legais-padrao` | `{ politicaPrivacidade, termosUso }` (RF14) |
| `POST /v1/landings/{id}/imagens` | `multipart/form-data`: `arquivo`, `uso` → `ImagemLandingResposta` (RF17) |
| `GET /v1/landings/{id}/imagens/{imagemId}/conteudo` | Bytes WebP da miniatura (RF18) |
| `DELETE /v1/landings/{id}/imagens/{imagemId}` | Remover imagem (RF18) |
| `POST /v1/landings/{id}/previa` | `{ url, expiraEm }` (RF21) |
| `POST /v1/landings/{id}/publicar` | `{ prazoHoras, cienteSemGarantia: true }` + `Idempotency-Key` → `{ landing, publicacao }` (RF26) |
| `POST /v1/landings/{id}/renovar` | `{ prazoHoras }` + `Idempotency-Key` → `{ landing, publicacao }` (RF29) |
| `GET /v1/landings/{id}/publicacoes` | Histórico (RF31) |
| `GET /v1/carteira` | Saldo disponível no resumo (spec 004 da API, `carteira:ler-saldo`) |

Campos usados de `LandingResposta`: `id`, `nome`, `slug`, `url`, `status`, `slugEditavel`,
`venceEm`, `vencidaEm`, `renovavelAte`, `publicadaPrimeiraVezEm`, `pendencias[{ campo,
mensagem }]`, `dados.{empresa, contato, institucional, legal, identidadeVisual}`,
`imagens[{ id, uso, largura, altura, tamanhoBytes }]`, `criadoEm`, `atualizadoEm`. O motivo de
retirada é exibido quando o contrato gerado trouxer o campo (a resposta de exemplo da API não
o mostra; ver Lacunas).

**Erros tratados na tela** (código → comportamento): `LANDING_NAO_ENCONTRADA` → estado
vazio 404; `LANDING_SLUG_INVALIDO`, `LANDING_SLUG_INDISPONIVEL`, `LANDING_SLUG_NAO_EDITAVEL`
→ erro no campo slug; `LANDING_LIMITE_ORGANIZACAO`, `LANDING_EDICAO_NAO_PERMITIDA`,
`LANDING_PRAZO_INVALIDO`, `LANDING_PRECO_INDISPONIVEL`, `LANDING_AVISO_NAO_CONFIRMADO`,
`LANDING_JA_PUBLICADA`, `LANDING_RENOVACAO_NAO_PERMITIDA`, `LANDING_RENOVACAO_FORA_DO_PRAZO`,
`LANDING_NAO_PODE_EXCLUIR` → `Aviso` com `detail` e rastreio; `LANDING_INCOMPLETA` → lista
de pendências (RF28); `LANDING_IMAGEM_*` e `LANDING_ARMAZENAMENTO_INDISPONIVEL` → erro no
campo de imagem; `CARTEIRA_SALDO_INSUFICIENTE` → falta e atalho (RF28);
`IDENTIDADE_EMAIL_NAO_CONFIRMADO`, `IDENTIDADE_CADASTRO_INCOMPLETO` → `Aviso` com o
`detail` (as guardas da 001/002 já levam à confirmação); 400 de validação → `erros[]` nos
campos.

**Mapa de status** (`src/compartilhado/dominio/status-landing.ts`, com `satisfies` sobre o registro
completo de `StatusLanding`): `RASCUNHO` neutro, `PUBLICADA` sucesso com ponto,
`VENCIDA` alerta, `RETIRADA` erro, `APAGADA` neutro contorno.

**Tempo real:** nenhuma entrada nova em `RECURSOS_POR_EVENTO`; a API não publica evento de
landing. O aviso `landing.perto_de_vencer` chega como notificação (spec 003 do app).

**Variável de implantação nova** (nginx, não `VITE_*`): `LANDING_ORIGEM` (produção
`https://*.lp.cronn.dev`; local `http://*.lp.localhost:3333`), usada no
`default.conf.template` da 001 em `frame-src`; `img-src` passa a incluir `${API_URL}`.

### Integrações externas

Nenhuma nova. O app só fala com a `wabazsms-api`; a prévia e a página publicada são
servidas pela própria API no domínio das landings. Testes simulam a API com MSW.

## Dependências

- Spec 001 do app (catálogo de componentes, `cliente-http.ts`, `useChaveIdempotencia`,
  `useFiltrosUrl`, nginx com CSP por modelo).
- Spec 002 do app (cliente Orval gerado, contrato provisório removido, guardas de conta
  verificada).
- Spec 003 do app (`useContagemRegressiva` em `src/compartilhado/hooks`; notificações).
- Spec 004 do app (consulta de saldo e extrato que esta spec invalida).
- Spec 008 da API (`wabazsms-api`) publicada no `openapi.json`.

## Decisões técnicas (ADRs)

### ADR-001 — Uma seção por etapa, salva com `PATCH` parcial (atende: RF09, RF10, RF24)
- **Contexto:** a API substitui só a seção enviada e devolve as pendências (RF03 da API); o
  protótipo salvava tudo de uma vez no fim.
- **Decisão:** cada etapa é um formulário próprio, com o esquema da sua seção, e salva só
  `dados.{secao}`; a etapa atual fica na URL (`?etapa=`).
- **Motivo:** o cliente não perde trabalho ao fechar a aba e o erro de uma seção não trava as
  outras. Descartado: um formulário único gigante (validação acoplada e perda do rascunho) e
  salvamento automático a cada tecla (muitas requisições e conflito com a validação ao sair
  do campo da skill `formularios-erros`).
- **Consequências:** ao trocar de etapa com alterações, a `BarraSalvar` pede decisão (RF15).

### ADR-002 — Prévia só pela API, num `iframe` (atende: RF21, RF22, RF23)
- **Contexto:** o protótipo tinha "Prévia ao vivo — Atualiza ao digitar", montada no próprio
  app; a API renderiza no servidor os três modelos e oferece prévia por token temporário com
  `frame-ancestors` liberado para a `APP_URL` (RF12 e RF29 da API).
- **Decisão:** a prévia é a URL de `POST /v1/landings/{id}/previa` num `iframe`, com
  Desktop/Mobile e "Abrir em nova aba"; não há prévia ao vivo no app.
- **Motivo:** uma só fonte de renderização: o cliente vê exatamente o que será publicado.
  Descartado: reimplementar os três modelos em React (duplicação, divergência com o publicado
  e risco de interpretar texto do cliente de forma diferente da API).
- **Consequências:** a prévia reflete só o que foi salvo; a etapa salva antes de pedir a
  prévia. A CSP do app precisa de `frame-src` para o domínio das landings (ADR-004).

### ADR-003 — Miniaturas por elemento `img` apontando para a API (atende: RF18)
- **Contexto:** as imagens ficam em bucket privado, lidas pela rota autenticada
  `GET .../imagens/{imagemId}/conteudo` (sem URL pública nem pré-assinada).
- **Decisão:** elemento `img` com `src` no endereço da API; o cookie `SameSite=Lax` vai na requisição
  porque app e API são o mesmo site (`localhost:5180`/`localhost:3333`;
  `app.sms.cronn.dev`/`api.sms.cronn.dev`).
- **Motivo:** sem código HTTP à mão nem conversão para `blob:`. Descartado: baixar os bytes
  pelo cliente gerado e criar `URL.createObjectURL` (mais código e gestão de memória sem
  ganho).
- **Consequências:** a CSP do app inclui a origem da API em `img-src`; se o app e a API um
  dia ficarem em sites diferentes, esta decisão precisa ser revista.

### ADR-004 — CSP com `LANDING_ORIGEM` e origem da API (atende: RNF03, RF18, RF21)
- **Contexto:** a CSP do nginx da 001 (ADR-011 da 001) não permite `iframe` nem imagem de
  outra origem.
- **Decisão:** nova variável de implantação `LANDING_ORIGEM` no `default.conf.template`
  (`frame-src ${LANDING_ORIGEM}`) e `img-src 'self' data: ${API_URL}`.
- **Motivo:** a mesma imagem Docker serve qualquer ambiente, como já decidido na 001.
  Descartado: `frame-src *` (abre o app a qualquer origem) e valor fixo no build.
- **Consequências:** a implantação define `LANDING_ORIGEM`; o `README` e o `.env.example`
  documentam o valor local.

### ADR-005 — `FormData` passa pelo mutator sem `Content-Type` forçado (atende: RF17)
- **Contexto:** o envio de imagem é `multipart/form-data`; o `cliente-http.ts` da 001 lida
  com JSON e precisa deixar o navegador definir o `boundary`.
- **Decisão:** conferir o mutator e, se necessário, evoluí-lo de forma compatível: quando o
  corpo for `FormData`, não definir `Content-Type`; teste unitário cobre os dois casos.
- **Motivo:** um mutator para tudo (skill `consumo-api`). Descartado: `fetch` à mão para o
  upload (proibido pela constituição).
- **Consequências:** o teste do mutator ganha o caso `FormData`.

### ADR-006 — Pré-validação de imagem no app só por tipo e tamanho (atende: RF17, RF20)
- **Contexto:** a API valida tipo real, decodificação, 5 MB e 4000 × 4000 px (RF09 da API).
- **Decisão:** o app recusa antes do envio só o que é barato saber: tipo declarado do arquivo
  (JPEG, PNG, WebP) e tamanho acima de 5 MB (DP-22); dimensões e conteúdo ficam com a API.
- **Motivo:** evita enviar 20 MB para receber erro, sem duplicar a regra completa. Descartado:
  decodificar a imagem no navegador para medir dimensões (custo e duplicação).
- **Consequências:** os limites ficam em constantes nomeadas que citam o DP-22; a API
  continua sendo a autoridade.

### ADR-007 — Sem "retirar do ar" pelo cliente (atende: RF03, RF33)
- **Contexto:** o pedido citava "retirar/excluir"; a API só permite excluir `RASCUNHO` ou
  `VENCIDA` e só a plataforma retira uma landing publicada (RF23 e RF24 da API).
- **Decisão:** o app oferece "Excluir" só nesses dois estados e não oferece retirar; a
  retirada fica no painel da plataforma (spec 008 do app).
- **Motivo:** não inventar rota. Descartado: chamar `DELETE` em landing publicada (a API
  recusa com `LANDING_NAO_PODE_EXCLUIR`).
- **Consequências:** registrado como lacuna; se a API ganhar a rota, entra numa spec nova.

### ADR-008 — Publicar e renovar usam o mesmo modal de prazo (atende: RF25, RF29)
- **Contexto:** as duas ações escolhem 24, 48 ou 72 h e cobram da carteira.
- **Decisão:** um componente `modal-prazo-landing` com a opção de exibir a confirmação de
  "não garante aprovação" (obrigatória em publicar, exibida como aviso em renovar).
- **Motivo:** uma forma só de mostrar preço e saldo. Descartado: dois modais quase iguais.
- **Consequências:** o teste cobre os dois modos.

### ADR-009 — Componentes compartilhados e etapas clicáveis (atende: RF03, RF09, RF27)
- **Decisão:** o selo de status da landing sai de `plataforma/componentes/selo-landing.tsx` para `compartilhado/ui/selo-status-landing.tsx`, e o atalho de recarga sai de `pedidos/componentes` para `compartilhado/ui/atalho-recarga.tsx`. O `Stepper` ganha `aoSelecionar` opcional, que deixa as etapas clicáveis sem mudar as outras telas. O `aplicarErrosDosCampos` converte o nome do campo, e `mensagensPorCampo` aceita campos aninhados (`redesSociais.site`, `servicos.*.titulo`).
- **Motivo:** a regra de lint proíbe uma funcionalidade importar outra. Os erros da API chegam com o caminho do campo aninhado.

### ADR-010 — Detalhes de tela definidos na execução (atende: RF09 a RF16, RF21, RF25 a RF28)
- **Decisão:**
  - **Alteração não salva:** usa o `useBlocker` do React Router. A barra "Salvar" ou "Descartar" aparece quando a navegação fica retida, e uma falha ao salvar mantém a pessoa na etapa com os erros.
  - **Prévia:** fica guardada na página de edição e é pedida uma vez a cada vez que a etapa aparece. O `iframe` usa `sandbox=""`.
  - **Publicar:** o modal de prazo fecha quando abre a confirmação de pagamento. Com `LANDING_INCOMPLETA`, volta ao modal com a lista do que falta e links para cada etapa. Preços e saldo são relidos a cada abertura.
  - **Campos e ações:** o segmento é texto livre, e o slug tem o botão próprio "Salvar endereço". "Publicar" só aparece em `RASCUNHO`; nos outros estados a etapa leva ao detalhe para renovar. O `LinkEndereco` fica local na funcionalidade.
- **Motivo:**
  - **Navegação e publicação:** não há dois modais abertos ao mesmo tempo, e a pessoa não perde o que digitou.
  - **Segmento e publicar:** a API não oferece lista de segmentos e recusa publicar fora do rascunho.

### ADR-011 — Ajustes ao contrato real da API (atende: RF08, RF11, RF17 a RF20, RF24, RF33)
- **Decisão:**
  - o `motivo` da verificação de slug vem como código (`INVALIDO`, `RESERVADO`, `EM_USO`) e o app traduz;
  - a retirada mostra só o aviso fixo, porque a resposta não traz o motivo (lacuna 2);
  - o envio de imagem já liga a imagem à landing, e a remoção já desliga, mas o `PATCH` da identidade visual substitui a seção inteira, então o app reenvia o logotipo e a galeria atuais junto;
  - os erros do `PATCH` vêm como `dados.contato.email` e as pendências como `contato.email`, e o app aceita os dois;
  - o `cliente-http.ts` já aceitava `FormData` sem mudança, e um teste cobre o caso (ADR-005).
- **Motivo:** o contrato publicado vale sobre o texto da spec.

## Riscos e trade-offs

- Prévia vencida (30 min) com a aba aberta → a etapa pede outra ao ser exibida (RF23).
- Navegador que bloqueia cookie de terceiros em `iframe` → a prévia não depende de cookie
  (token na URL, RF12 da API).
- Cliente edita sem salvar e abre a prévia → a etapa salva antes de pedir a prévia (RF21).
- Preço muda entre abrir o modal e confirmar → a API cobra o preço vigente; o modal recarrega
  os preços ao abrir.

### Lacunas do contrato da API

1. Não há rota para o cliente retirar do ar uma landing publicada (ADR-007).
2. O exemplo de `LandingResposta` não traz o motivo de retirada (`retirada_motivo` existe na
   tabela); o app exibe o motivo só se o contrato gerado trouxer o campo (RF32).
3. As specs 007–009 da API usam `landings.gerenciar`; vale `landings:gerenciar` (spec 003 da
   API).

## Critérios de aceitação

- [x] (RF01, RF02) A lista DEVE chamar `GET /v1/landings` com `pagina` e `status` da URL e
  exibir "Publicada" para `PUBLICADA`. (Vitest + MSW)
- [x] (RF03) Uma landing `PUBLICADA` NÃO DEVE ter a ação "Excluir"; uma `VENCIDA` DEVE ter.
  (Vitest)
- [x] (RF04) Com `itens: []`, DEVE aparecer "Nenhuma landing page criada" e o botão "Criar
  nova landing page". (Vitest)
- [x] (RF05) A lista, o detalhe e o modal de publicação DEVEM conter "A landing não garante a
  aprovação pela Meta.". (Vitest)
- [x] (RF06, RF08) QUANDO o slug sair de foco e a API responder `{ disponivel: false, motivo }`,
  o campo DEVE mostrar o motivo; com 409 `LANDING_SLUG_INDISPONIVEL` no envio, o `detail` DEVE
  aparecer no campo slug. (Vitest)
- [x] (RF07) QUANDO `POST /v1/landings` responder 201, o app DEVE navegar para
  `/landings/{id}/editar?etapa=empresa`. (Vitest)
- [x] (RF09) O `Stepper` DEVE ter seis etapas na ordem do RF09 e a atual com
  `aria-current="step"`. (Vitest)
- [x] (RF10) "Salvar e continuar" na etapa Contato DEVE enviar `PATCH` cujo corpo tenha só
  `dados.contato`. (Vitest + MSW)
- [x] (RF11) Um `erros: [{ campo: "contato.email", mensagem }]` da API DEVE aparecer no campo
  E-mail. (Vitest)
- [x] (RF12) Com `slugEditavel: false`, o slug DEVE estar só para leitura. (Vitest)
- [x] (RF14) "Usar modelo" DEVE preencher os dois campos legais sem chamar `PATCH`, e o aviso
  do jurídico DEVE estar visível. (Vitest)
- [x] (RF15) Mudar de etapa com alteração não salva DEVE exibir "Você tem alterações não
  salvas.". (Vitest)
- [x] (RF16) Abrir `/landings/{id}/editar` de landing `RETIRADA` DEVE levar a `/landings/{id}`.
  (Vitest)
- [x] (RF17) Um arquivo `image/gif` ou de 6 MB NÃO DEVE gerar requisição; um PNG de 1 MB DEVE
  gerar `POST .../imagens` com `FormData` contendo `arquivo` e `uso=LOGO`, sem
  `Content-Type: application/json`. (Vitest + MSW; teste do mutator, ADR-005)
- [x] (RF18, RF19) As miniaturas DEVEM ter `src` terminando em
  `/imagens/{imagemId}/conteudo` e `alt`; com 6 imagens de galeria, o botão de nova imagem de
  galeria DEVE estar desabilitado. (Vitest)
- [x] (RF20) Um 400 `LANDING_IMAGEM_DIMENSOES_INVALIDAS` DEVE mostrar o `detail` junto do campo
  de imagem. (Vitest)
- [x] (RF21, RF22) Na etapa de publicação, o `iframe` com título "Prévia da landing" DEVE ter
  `src` igual à `url` devolvida por `POST .../previa`; "Mobile" DEVE reduzir a largura; "Abrir
  em nova aba" DEVE ter `rel="noopener noreferrer"`. (Vitest)
- [x] (RF23) Com `expiraEm` no passado, reabrir a etapa DEVE chamar `POST .../previa` de novo.
  (Vitest com relógio falso)
- [x] (RF24) Com `pendencias` não vazio, "Publicar landing page" DEVE estar desabilitado e cada
  pendência DEVE ter link para `?etapa=` da seção do campo. (Vitest)
- [x] (RF25) O modal DEVE listar os prazos com os valores de `GET /v1/landings/precos` e o
  saldo após = saldo − preço; "Continuar" só habilita com a caixa do aviso marcada. (Vitest)
- [x] (RF26, RNF04) A publicação DEVE enviar `{ prazoHoras: 48, cienteSemGarantia: true }` com
  `Idempotency-Key` UUID; uma segunda tentativa após erro 500 na mesma confirmação DEVE repetir
  a mesma chave. (Vitest + MSW)
- [x] (RF27) Após 201 da publicação, as consultas de landings, de `/v1/carteira` e de
  `/v1/carteira/lancamentos` DEVEM ser invalidadas e o toast "Landing page publicada" DEVE
  aparecer. (Vitest)
- [x] (RF28) Um 422 `CARTEIRA_SALDO_INSUFICIENTE` com `faltaCentavos: 350` DEVE mostrar
  "R$ 3,50" e "Adicionar saldo" para ADMIN; para OPERADOR sem `carteira:recarregar`, DEVE
  mostrar "Peça a um Admin ou ao Financeiro para recarregar.". Um 422 `LANDING_INCOMPLETA` DEVE
  listar os campos de `erros`. (Vitest)
- [x] (RF29, RF30) Uma landing `VENCIDA` com `renovavelAte` no futuro DEVE ter "Renovar", que
  envia `POST .../renovar` com `Idempotency-Key`; com `renovavelAte` no passado, não DEVE.
  (Vitest)
- [x] (RF31) O detalhe de landing `PUBLICADA` DEVE mostrar a contagem regressiva até `venceEm`
  e o histórico de publicações com valor em reais. (Vitest)
- [x] (RF32) Uma landing `RETIRADA` DEVE exibir "Esta landing foi retirada do ar pela Cronn.".
  (Vitest)
- [x] (RF33) Confirmar a exclusão DEVE chamar `DELETE /v1/landings/{id}` e voltar a
  `/landings`. (Vitest)
- [x] (RF34) Um 404 no detalhe DEVE exibir "Landing page não encontrada". (Vitest)
- [x] (RNF02) `grep -r "dangerouslySetInnerHTML" src/funcionalidades/landings` NÃO DEVE
  encontrar nada. (verificação no `pnpm check` por regra de lint ou teste)
- [x] (RNF03) O `default.conf.template` DEVE conter `frame-src ${LANDING_ORIGEM}` e a origem
  da API em `img-src`. (teste de arquivo ou revisão no `pnpm build`)
- [x] (RNF06) `pnpm check` DEVE passar com cobertura ≥ 80%.
- [x] (opcional, e2e integrado) Criar, preencher as seis etapas e publicar por 24 h com saldo
  de teste DEVE deixar a landing `PUBLICADA` e o endereço `http://{slug}.lp.localhost:3333`
  respondendo 200. (Playwright integrado, não obrigatório)

## Plano de implementação

1. Rodar `pnpm api:gerar` e conferir os tipos e esquemas de landings no gerado.
2. Mapa `status-landing.ts` com teste.
3. Conferir/evoluir o `cliente-http.ts` para `FormData` (ADR-005) com teste.
4. Rotas novas em `rotas.tsx` e títulos.
5. Página de lista com filtros, ações, exclusão e estado vazio, com testes.
6. Página de criação com verificação de slug, com testes.
7. Esqueleto da edição: `Stepper`, etapa na URL, `BarraSalvar`, mapa campo → etapa.
8. Etapas Empresa, Contato, Institucional (serviços 0..8), com esquemas e testes.
9. Etapa Legal com "Usar modelo", com testes.
10. Etapa Identidade visual: modelos, cores, estilos e `campo-imagem-landing` (upload,
    miniaturas, remoção), com testes.
11. Etapa Prévia e publicação: `use-previa-landing`, `iframe`, pendências, slug editável, com
    testes.
12. `modal-prazo-landing` (publicar e renovar) com `ResumoValores`, `ConfirmacaoAcao` e
    idempotência, com testes.
13. Página de detalhe (contagem regressiva, renovação, histórico, retirada, 404), com testes.
14. CSP do nginx (`LANDING_ORIGEM`, `img-src`), `.env.example`/`README`.
15. `pnpm check` e conferência visual contra o protótipo.

## Skills relacionadas

- `.agents/skills/arquitetura/` — pasta `funcionalidades/landings`, rotas e fronteiras.
- `.agents/skills/componentes-design/` — `Stepper`, `TabelaDados`, `Modal`, tokens e WCAG.
- `.agents/skills/formularios-erros/` — esquemas por seção, `erros[]`, confirmação de dinheiro.
- `.agents/skills/consumo-api/` — hooks gerados, invalidação, `Idempotency-Key`, mutator.
- `.agents/skills/seguranca/` — conteúdo não confiável, `iframe`, links `noopener`, CSP.
- `.agents/skills/convencoes/` — dinheiro em centavos, datas em `America/Sao_Paulo`.
- `.agents/skills/tecnologias/react/`, `tanstack-query/`, `react-router/`, `orval/`,
  `vitest/`, `docker/` — implementação, testes e CSP do nginx.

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
