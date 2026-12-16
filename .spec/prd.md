# PRD técnico — wabazsms-app

> PRD técnico deste repositório. O produto, o escopo, os requisitos (RF e RNF) e as
> decisões gerais estão no **PRD do produto**: `../wabazsms-docs/prd.md`.
> Aqui fica só o que é próprio do app. Referencie requisitos pelo identificador.

## Responsabilidade

Interface web do WabazSMS para clientes (organizações) e para o painel administrativo
da Cronn. Não contém regra de negócio: toda regra vive na API.

## Áreas e telas

Baseadas no protótipo (`../wabazsms-docs/prototipo/`), ajustadas ao PRD do produto.

| Área | Telas | Requisitos |
|---|---|---|
| Acesso | Cadastro, login (e-mail e Google), confirmação de e-mail, 2FA, redefinição de senha | RF-AUT-* |
| Visão geral | Dashboard (saldo, pedidos em andamento, taxa de sucesso, gastos) | RF-CAR-06, RF-PED-12 |
| Números | Comprar número (com ativação opcional na WABA), meus pedidos, detalhe com linha do tempo | RF-PED-*, RF-META-05 a 07 |
| Integrações | Contas Meta (conectar BM), gestão de BMs, WABAs e números | RF-META-* |
| Landing de verificação | Lista, criação guiada em etapas, prévia, publicação | RF-LP-* |
| Financeiro | Carteira, recarga Pix, extrato com CSV | RF-CAR-* |
| Organização | Equipe e convites, chaves de API e webhooks, configurações, troca de organização | RF-ORG-*, RF-API-* |
| Plataforma (Cronn) | Provedores, preços, organizações, pedidos, ajustes, estornos, saldo dos provedores | RF-ADM-* |

## Diferenças em relação ao protótipo

- O fluxo de compra não exige BM conectada; a ativação na WABA é um passo opcional.
- Só WhatsApp e só Brasil; sem seleção de país nem de modalidade, e com seleção de nível.
- Sem botão de "aumentar limite" na gestão de BMs (limites só exibidos).
- O Gerador de Links do protótipo fica fora desta fase (DP-09).

## Stack

React, Vite, Tailwind CSS com shadcn/ui, TanStack Query, React Router, Orval, Zod,
Vitest, Testing Library, Playwright, Docker. Versões exatas são fixadas na spec de
fundação, conferidas na documentação oficial.

## Decisões deste repositório

As ADRs do produto valem aqui. ADRs novas do app são registradas abaixo pela skill
`sdd-exec`.

### ADR-001 — Base do shadcn/ui: Base UI
- **Decisão:** `@base-ui/react` 1.9.0, estilo `base-nova`, primitivas em `src/compartilhado/ui/base/`.
- **Justificativa:** Base padrão do shadcn desde 07/2026 e recomendada pelo guia; Radix só valeria por legado, que não existe.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-002 — React Compiler ligado
- **Decisão:** `babel-plugin-react-compiler` 1.0.0 via `@rolldown/plugin-babel`; sem `useMemo`/`useCallback` por padrão; `useWatch` no lugar de `watch()`.
- **Justificativa:** Memoização automática e regras de pureza no ESLint; a versão experimental em Rust foi descartada.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-003 — API chamada direto por `VITE_API_URL`, sem proxy
- **Decisão:** O app chama `VITE_API_URL` + `/v1/...` com `credentials: 'include'`; SSE com `withCredentials: true`.
- **Justificativa:** Desenvolvimento igual à produção (entre origens); um proxy esconderia problemas de CORS. A API precisa de CORS com origem exata e credenciais.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-004 — Contrato provisório isolado até o OpenAPI existir
- **Decisão:** Sessão, saldo e notificações tipados à mão só em `src/compartilhado/api/contrato-provisorio.ts`, com chaves no formato do Orval.
- **Justificativa:** Trocar pelo cliente gerado vira mudança em um arquivo; a primeira spec que gerar o cliente apaga o arquivo.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-005 — Guardas por middleware do React Router
- **Decisão:** `exigirSessao`, `exigirCadastroCompleto` e `levarAoInicioCerto` no layout principal; `exigirPermissao` vem de `handle.permissao` de cada rota (mesma tabela do menu). Usuário só da plataforma começa em `/plataforma`.
- **Justificativa:** Regra num lugar só, antes de qualquer `loader`; a API continua decidindo (403).
- **Origem:** spec `001-fundacao-design-system`.

### ADR-006 — Fronteiras com `no-restricted-imports` gerado por pasta
- **Decisão:** O ESLint lê `src/funcionalidades` e proíbe uma funcionalidade de importar outra ou o `app`; `compartilhado` não importa `app`/`funcionalidades`; só `compartilhado/ui` usa `ui/base`.
- **Justificativa:** Regra nativa, sem plugin nem resolvedor de alias; pasta nova entra sozinha na regra.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-007 — Variante `secundario` como padrão do `Botao`
- **Decisão:** O `.btn` neutro do protótipo vira a variante `secundario`, padrão do componente.
- **Justificativa:** Reproduz o protótipo; ação principal pede `primario` ou `destaque` explicitamente.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-008 — Pasta `conta` e caminhos definitivos das áreas
- **Decisão:** Pastas `acesso`, `visao-geral`, `pedidos`, `integracoes-meta`, `landings`, `carteira`, `organizacao`, `conta` e `plataforma`, com os caminhos da spec 001.
- **Justificativa:** Perfil e segurança são do usuário, não da organização.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-009 — Toast próprio com região `aria-live`
- **Decisão:** `Toaster` próprio (`useSyncExternalStore`), `polite` e `assertive` para erro, 5 s, visual do protótipo; chamável fora de componente.
- **Justificativa:** Visual idêntico sem dependência nova; Sonner exigiria sobrescrever o visual.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-010 — CNPJ alfanumérico aceito
- **Decisão:** Validação de CPF e de CNPJ de 14 posições, numérico ou alfanumérico (dígito pelo código ASCII − 48).
- **Justificativa:** A Receita emite CNPJ alfanumérico desde 07/2026; a API precisa aceitar o mesmo formato.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-011 — Imagem com nginx não root e CSP por modelo
- **Decisão:** Estágio final `nginx/nginx-unprivileged:1.30-alpine` na porta 8080 com `default.conf.template`: fallback de SPA, cache longo em `/assets/`, `no-cache` no resto e cabeçalhos de segurança; `${API_URL}` entra na CSP ao subir o contêiner. `'unsafe-inline'` só em estilo; HSTS no proxy.
- **Justificativa:** A mesma imagem serve qualquer ambiente; a implantação define `API_URL` além do `VITE_API_URL` de build.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-012 — `staleTime` de 30 s, cobertura sem `ui/base` e React Compiler fora dos testes unitários
- **Decisão:** `staleTime: 30_000`; cobertura exclui `ui/base`, gerado, testes, `main.tsx` e `*.d.ts`; o compilador entra no `dev` e no `build`, não no Vitest.
- **Justificativa:** Tempo real chega por SSE; a cobertura mede o código escrito, não os ramos de cache do compilador (o e2e cobre o build com compilador).
- **Origem:** spec `001-fundacao-design-system`.

### ADR-013 — `@faker-js/faker` como dependência de desenvolvimento
- **Decisão:** `@faker-js/faker` 10.6.0 exato em `devDependencies`.
- **Justificativa:** Os mocks `*.faker.ts`/`*.msw.ts` gerados pelo Orval dependem dele; só usado em teste.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-014 — `cn` estendido com os nomes dos tokens
- **Decisão:** `cn` criado com `createCn` informando os raios, sombras e animações de `tokens.css`; `ui/base` usa esse `cn`.
- **Justificativa:** Sem isso, `className` não substitui classes com nomes próprios; token novo desses tipos entra também em `cn.ts`.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-015 — Typecheck próprio para o e2e
- **Decisão:** `tsconfig.e2e.json` (estende o `tsconfig.json`, tipos `node` e `vite/client`) cobre `e2e/` e `playwright.config.ts`, no `typecheck` e no ESLint.
- **Justificativa:** O e2e usa os tipos do contrato e quebra quando o contrato muda.
- **Origem:** spec `001-fundacao-design-system`.

### ADR-016 — Segundo fator em `/entrar/segundo-fator`
- **Decisão:** A tela do segundo fator fica em `/entrar/segundo-fator` e `/dois-fatores` sai. O `voltar` vale no login por senha; no retorno do Google o destino é `/`.
- **Justificativa:** Um caminho só para os dois logins, o mesmo para onde a API redireciona o Google com 2FA.
- **Origem:** spec `002-acesso-conta` (ADR-001 da spec).

### ADR-017 — Turnstile na funcionalidade de acesso, renderização explícita
- **Decisão:** Componente em `funcionalidades/acesso/componentes/turnstile.tsx` com carregador de script próprio, `theme: 'light'` e a variável `VITE_TURNSTILE_CHAVE_SITE`. O script só carrega nas telas com desafio; a CSP libera `https://challenges.cloudflare.com` em `script-src` e `frame-src`.
- **Justificativa:** Só o acesso usa o desafio; o nome segue a constituição do app (o guia usa `VITE_TURNSTILE_SITE_KEY`). O app só tem tema claro, então o widget não segue o tema escuro do sistema.
- **Origem:** spec `002-acesso-conta` (ADR-002 da spec).

### ADR-018 — "Esqueci a senha" usa a ação `redefinicao` do Turnstile
- **Decisão:** O widget de `/esqueci-senha` envia `action: redefinicao`; entrada usa `login` e cadastro `cadastro`.
- **Justificativa:** A spec previa `login`, mas o código da API aceita as ações `cadastro`, `login` e `redefinicao`; vale o que a API confere.
- **Origem:** spec `002-acesso-conta` (ADR-003 da spec, revisada na execução).

### ADR-019 — Google por navegação de página inteira e botão condicional
- **Decisão:** O botão faz `window.location.assign` para a rota de início da API com `retorno` saneado e só aparece com `googleHabilitado: true`; se a consulta de opções falhar, o botão não aparece.
- **Justificativa:** `fetch` não segue o consentimento do Google e nenhum segredo fica no navegador.
- **Origem:** spec `002-acesso-conta` (ADR-004 da spec).

### ADR-020 — QR Code no navegador com `uqr`
- **Decisão:** `QrCode` em `compartilhado/ui` com `uqr` 0.1.3 (correção M, um único `path` SVG), carregado só em `/conta/seguranca`.
- **Justificativa:** O segredo do 2FA não sai do navegador para outro serviço.
- **Origem:** spec `002-acesso-conta` (ADR-005 da spec).

### ADR-021 — "Minha conta" só de leitura; senha muda por redefinição
- **Decisão:** A aba "Dados" mostra a `SessaoAtual` sem edição; "Redefinir senha" (ou "Criar senha") leva a `/esqueci-senha`, sem e-mail na URL.
- **Justificativa:** A API não tem rota de edição de perfil nem de troca de senha com a senha atual.
- **Origem:** spec `002-acesso-conta` (ADR-006 da spec).

### ADR-022 — Guarda `exigirSegundoFator` e orientação em `/conta/seguranca`
- **Decisão:** Rotas com `handle.segundoFator` (`organizacao` ou `plataforma`) levam a `/conta/seguranca?obrigatoria=1&voltar=` quando falta 2FA; o 403 de 2FA vira toast com atalho.
- **Justificativa:** A `SessaoAtual` não diz se a sessão passou pelo segundo fator; `exigeSegundoFator` e `doisFatoresAtivo` bastam na prática e o 403 cobre o resto.
- **Origem:** spec `002-acesso-conta` (ADR-007 da spec).

### ADR-023 — `/confirmar-email` com dois modos
- **Decisão:** Com `?token=` a rota é pública e confirma uma vez; sem token exige sessão e oferece reenvio. Qualquer 400 na confirmação é tratado como link inválido.
- **Justificativa:** Um endereço só, igual ao do e-mail da API; o link pode abrir em outro navegador.
- **Origem:** spec `002-acesso-conta` (ADR-008 da spec).

### ADR-024 — Convite em página pública com três caminhos
- **Decisão:** `/convites/aceitar` mostra uma ação conforme convite e sessão: aceitar, entrar, criar conta ou trocar de conta. O cadastro com convite válido trava o e-mail; se a consulta do convite falhar, o cadastro abre sem convite.
- **Justificativa:** Cobre os casos da API sem rota nova e sem aceitar nada sem clique.
- **Origem:** spec `002-acesso-conta` (ADR-009 da spec).

### ADR-025 — Cliente gerado na casca; contrato provisório só para as specs 003 e 004 da API
- **Decisão:** Sessão, autenticação, conta e sessões usam o cliente do Orval. Troca de organização, carteira (`/v1/carteira`), notificações, convites, `sessao.encerrada` e `organizacaoExigeSegundoFator` ficam em `src/compartilhado/api/contrato-provisorio.ts`, comentado com a spec da API que os entrega. O Orval gera com `query: { signal: true }`.
- **Justificativa:** O OpenAPI ainda não tem essas rotas; o arquivo único mantém a troca em um lugar. O RF01 da spec 002 (apagar o arquivo) fica pendente até a API publicar as specs 003 e 004.
- **Origem:** spec `002-acesso-conta` (ADR-010 da spec, aplicada em parte).

### ADR-026 — `sessao.encerrada` tratado por motivo no mesmo fluxo SSE
- **Decisão:** `SESSAO` navega para `/entrar` e limpa o cache; `MEMBRO` remove a sessão e vai para `/`; `ORGANIZACAO_TROCADA` invalida tudo e avisa. Corpo fora do contrato vale como `SESSAO`.
- **Justificativa:** Uma conexão por layout; o usuário recebe explicação em vez de só ver a tela mudar.
- **Origem:** spec `002-acesso-conta` (ADR-011 da spec).

### ADR-027 — Playwright integrado contra a API local
- **Decisão:** `playwright.integrado.config.ts` (`pnpm test:e2e:integrado`): build próprio em `dist-e2e-integrado`, preview na 5180, um worker, stub do Turnstile, Mailpit para os e-mails, TOTP próprio e contas criadas pelo teste. A configuração global falha com orientação se a API não estiver no ar.
- **Justificativa:** Prova o contrato de ponta a ponta sem serviço pago nem credencial do seed; o e2e com rede simulada continua no `pnpm test:e2e`.
- **Origem:** spec `002-acesso-conta` (ADR-012 da spec).

### ADR-028 — `@axe-core/playwright` para medir WCAG
- **Decisão:** `@axe-core/playwright` 4.14.1 em `devDependencies`, usado no e2e simulado e no integrado. A regra `color-contrast` fica desligada (com comentário `PENDENTE`) até a decisão sobre o token `--cor-texto-3`.
- **Justificativa:** Mede WCAG 2.2 AA de forma repetível; o token do protótipo (#8b8a84, 3,46:1 sobre branco) fica abaixo do AA e mudar token é decisão do Gabriel.
- **Origem:** spec `002-acesso-conta` (ADR-013 da spec).

### ADR-029 — Códigos de recuperação exibidos uma vez, sem arquivo
- **Decisão:** `Modal` sem fechar por fora, com "Copiar todos" e "Concluir" só depois de marcar "Guardei os códigos em lugar seguro"; mutações com segredo usam `gcTime: 0` e `reset` ao sair.
- **Justificativa:** Menos superfície para o segredo; quem perder os códigos gera novos.
- **Origem:** spec `002-acesso-conta` (ADR-014 da spec).

### ADR-030 — Abas da conta controladas por rota
- **Decisão:** `/conta`, `/conta/seguranca` e `/conta/sessoes` usam o `Abas` controlado e navegam ao trocar de aba; só a aba ativa monta o `Outlet`.
- **Justificativa:** Reaproveita o componente do design system e mantém um endereço por aba.
- **Origem:** spec `002-acesso-conta`.

### ADR-031 — Entrar e cadastro sempre conferem a sessão na API
- **Decisão:** `redirecionarSeAutenticado` consulta `/v1/sessao` com `staleTime: 0`; sem resposta da API a tela abre e o envio mostra o erro.
- **Justificativa:** Logo depois de sair, o cache ainda guarda a sessão encerrada e levaria de volta ao início.
- **Origem:** spec `002-acesso-conta`.

### ADR-032 — `AvisoErroApi`, `CampoCodigoDoisFatores` e `QrCode` em `compartilhado/ui`
- **Decisão:** Os três componentes ficam no design system, com entrada no catálogo.
- **Justificativa:** São usados por acesso e por conta; as fronteiras do ESLint proíbem uma funcionalidade importar outra.
- **Origem:** spec `002-acesso-conta`.

### ADR-033 — Chave de teste do Turnstile fora de produção e build barrado sem chave
- **Decisão:** `.env.example` e o e2e usam a chave pública de teste da Cloudflare; o `Dockerfile` recebe `VITE_TURNSTILE_CHAVE_SITE` como `ARG` e falha o build se ela vier vazia.
- **Justificativa:** Desenvolvimento e testes sem conta na Cloudflare; a imagem de produção nunca sai sem chave.
- **Origem:** spec `002-acesso-conta`.

### ADR-034 — `/organizacao/api` em "em breve" até a spec 009 da API
- **Decisão:** a página `/organizacao/api` mostra só o estado "Chaves de API e webhooks em breve" e o link "Documentação da API" (`VITE_API_URL` + `/v1/docs`, RF26). Fica isolada em `funcionalidades/organizacao/paginas/pagina-api.tsx`, comentada; a rota de detalhe de webhook não é registrada. A spec 005 fica "Bloqueada" até a API publicar a spec 009.
- **Justificativa:** o `openapi.json` não tem rotas de chaves nem de webhooks; inventar contrato viola a constituição. O estado explícito evita tela vazia ou quebrada.
- **Origem:** spec `005-organizacao-integracoes` (RF21 a RF39 pendentes).

### ADR-035 — Área `/organizacao/*` atrás da guarda de 2FA
- **Decisão:** equipe, API e configurações usam `segundoFator: 'organizacao'` na rota (guarda `exigirSegundoFator` da spec 002); as ações aparecem por `podeNaApi(...)` com as permissões da `SessaoAtual`.
- **Justificativa:** a API exige 2FA para `organizacao:editar`, `equipe:gerenciar` e `integracoes:gerenciar`; esconder não é proteger, a API decide.
- **Origem:** spec `005-organizacao-integracoes` (ADR-001 da spec).

### ADR-036 — Organização bloqueada e troca de organização a partir da sessão
- **Decisão:** o selo "Bloqueada" no seletor e o aviso do layout vêm de `organizacoes[].status` da sessão; um 403 `ORGANIZACAO_BLOQUEADA` recarrega a sessão sem ir para `/entrar`. O seletor trata o próprio erro da troca (toast com o `detail`; 404 recarrega a sessão e fica na página).
- **Justificativa:** um só lugar de verdade (a sessão) e nenhum logout por um estado que não é de autenticação.
- **Origem:** spec `005-organizacao-integracoes` (ADR-002 da spec).

### ADR-037 — Configurações enviam só os campos alterados, com `BarraSalvar`
- **Decisão:** o `PATCH /v1/organizacao` leva só os campos que mudaram (documento sem máscara, telefone apagado como `null`); sem mudança real, nada é enviado. O formulário usa `values` com `keepDirtyValues` para não perder edição quando o evento `organizacao.atualizada` chega, e o `reset` manual (Descartar e fim do salvamento) desliga `keepDirtyValues`, porque o React Hook Form herda o `resetOptions`.
- **Justificativa:** evita sobrescrever alteração feita por outro Admin e mantém o contrato do RF08.
- **Origem:** spec `005-organizacao-integracoes` (ADR-003 da spec).

### ADR-038 — Rótulos e descrições de perfil em `compartilhado/dominio/perfis.ts`
- **Decisão:** `rotuloPerfil`, `descricaoPerfil` e `PERFIS_ORGANIZACAO` ficam no domínio compartilhado; o perfil `ADMIN` aparece como "Administrador", como no protótipo. Status de membro, situação de convite e status da organização ficam em `compartilhado/dominio/organizacao.ts`.
- **Justificativa:** seletor, conta, equipe e convite usam os mesmos textos.
- **Origem:** spec `005-organizacao-integracoes` (ADR-004 da spec).

### ADR-039 — Campos do protótipo sem contrato ficam de fora
- **Decisão:** configurações têm só nome, documento, e-mail de contato e telefone; o convite tem só e-mail e perfil. Ficam de fora site, e-mail financeiro, preferências, nome e mensagem do convite e os cartões de contagem por perfil da tela Equipe.
- **Justificativa:** não inventar campo nem rota; dado decorativo sem gravação seria falso.
- **Origem:** spec `005-organizacao-integracoes` (ADR-008 da spec).

### ADR-040 — Perfil alterado em diálogo; ações também na linha do próprio usuário
- **Decisão:** "Alterar perfil" abre um `Modal` com `Escolha` por perfil (com a descrição), em vez de trocar direto no menu como o protótipo. Desativar, reativar e remover pedem `ConfirmacaoAcao`; 422 `ORGANIZACAO_SEM_ADMIN_ATIVO` e outros erros ficam no diálogo, e 404/409 de estado mudado fecham, mostram o `detail` em toast e recarregam a lista. As ações aparecem também na linha do próprio usuário.
- **Justificativa:** mudança de permissão é ação de risco e pede confirmação; a regra do último Admin é da API (RF14), não do app.
- **Origem:** spec `005-organizacao-integracoes` (decisão da execução, sem o Gabriel).

### ADR-041 — Contrato provisório só com o saldo da carteira
- **Decisão:** troca de organização, notificações, convites, permissões e `exigeSegundoFator` passaram para o cliente do Orval. `contrato-provisorio.ts` guarda só `GET /v1/carteira` (saldo do cabeçalho), que depende da spec 004 da API. A consulta pública do convite (`POST /v1/convites/consultar`) vira `queryOptions` sobre a função gerada, sem cache entre visitas. Substitui a parte correspondente da ADR-025.
- **Justificativa:** a API publicou a spec 003; o arquivo provisório some quando a 004 chegar.
- **Origem:** spec `002-acesso-conta` (ADR-010 da spec, agora quase toda aplicada) e spec `005-organizacao-integracoes`.

### ADR-042 — Catálogo do SSE em `sse.ts` e fluxo reaberto por sessão e organização
- **Decisão:** os tipos e cargas de evento (`sessao.encerrada`, `organizacao.atualizada`, `notificacao.criada`...) ficam em `compartilhado/api/sse.ts`, porque o SSE não está no OpenAPI. `useEventosTempoReal` reabre o fluxo quando muda o id da sessão ou da organização ativa. `sessao.encerrada` com motivo `SESSAO` consulta `GET /v1/sessao` antes de sair: se o cookie ainda vale, nada acontece. A página de segurança recarrega a sessão logo depois de ativar a 2FA.
- **Justificativa:** ativar a 2FA cria uma sessão nova e encerra as outras (spec 002 da API); o fluxo antigo da própria aba recebe `sessao.encerrada` e, sem a conferência, deslogaria quem acabou de ativar.
- **Origem:** spec `005-organizacao-integracoes` (RF05) e risco da spec 002; complementa a ADR-026.

### ADR-043 — Taxa de sucesso por duas contagens da lista de pedidos
- **Decisão:** duas chamadas com `tamanho=1` (com código ÷ finalizados, 30 dias) e divisão só para exibição; "finalizado" = `CODIGO_RECEBIDO`, `CONCLUIDO`, `EXPIRADO`, `CANCELADO`.
- **Justificativa:** usa só o contrato existente, sem regra de negócio relevante na tela (é uma razão de contagens). Descartado: baixar todos os pedidos e contar no app (caro e limitado a 100 por página) e inventar uma rota de resumo.
- **Origem:** spec `003-numeros-pedidos` (ADR-001).

### ADR-044 — Sem cartão de "Gastos" nesta versão
- **Decisão:** não exibir o cartão; registrar a lacuna para a API oferecer um resumo da organização por período (gasto em pedidos e landings).
- **Justificativa:** nenhum dado falso nem cálculo caro no navegador; não inventar rota. Descartado: somar a página atual (valor errado) e mostrar o cartão só para Admin e Financeiro somando o extrato inteiro (até 50 000 lançamentos).
- **Origem:** spec `003-numeros-pedidos` (ADR-002).

### ADR-045 — Filtro "Criado por" depende do perfil
- **Decisão:** Admin escolhe o membro na lista de membros; Operador e Financeiro têm "Todos" e "Criados por mim" (o próprio `usuario.id` da sessão). Se `GET /v1/membros` responder 403 (Admin sem 2FA), o filtro cai para o modo "Todos"/"Criados por mim".
- **Justificativa:** atende o RF-PED-12 com o contrato atual. Descartado: montar a lista a partir dos `criadoPor` da página carregada (incompleta) e pedir rota nova sem necessidade imediata.
- **Origem:** spec `003-numeros-pedidos` (ADR-003).

### ADR-046 — Ponto de extensão da ativação na WABA no próprio formulário
- **Decisão:** o esquema da compra já tem `ativacaoWaba` opcional e nulo, o resumo e a confirmação mostram a linha "Ativar na WABA" quando preenchido, e a página reserva o espaço onde a 006 coloca `funcionalidades/pedidos/componentes/ativacao-waba/`.
- **Justificativa:** a 006 só acrescenta componentes na mesma funcionalidade, sem mexer no envio nem quebrar a fronteira. Descartado: componente em `compartilhado` com regra de Meta (mistura domínio) e deixar a 006 reescrever o formulário.
- **Origem:** spec `003-numeros-pedidos` (ADR-004).

### ADR-047 — Contagem regressiva por hook único com relógio local
- **Decisão:** `useContagemRegressiva` em `compartilhado/hooks`, um `setInterval` de 1 s por uso, devolvendo segundos, texto e `terminou`; `podeCancelar` na tela = `status === AGUARDANDO_CODIGO && terminou(cancelavelApos)`.
- **Justificativa:** um só lugar para a lógica de tempo, testável com relógio falso do Vitest. Descartado: `refetchInterval` para saber quando habilita (consulta periódica proibida pela skill `consumo-api`) e biblioteca de datas (dependência sem necessidade).
- **Origem:** spec `003-numeros-pedidos` (ADR-005).

### ADR-048 — Cancelamento no e2e integrado só com o Simulado sem código
- **Decisão:** o teste integrado de cancelamento roda quando `E2E_SIMULADO_SEM_CODIGO=1` (a API local foi iniciada com `SEM_CODIGO`) e é pulado com motivo explícito nos demais casos; o cancelamento é coberto sempre pelo Vitest e por um teste do modo simulado da 001 (`pnpm test:e2e`, `context.route`).
- **Justificativa:** não alterar a configuração da API a partir do teste nem esperar 20 min de janela. Descartado: rota de teste na API para mudar o comportamento (não existe; não inventar).
- **Origem:** spec `003-numeros-pedidos` (ADR-006).

### ADR-049 — Página de notificações numa funcionalidade própria
- **Decisão:** pasta `src/funcionalidades/notificacoes/` com `paginas/pagina-notificacoes.tsx` e `rotas.tsx`; o mapa de rótulos por `tipo` não é necessário (a API manda título e mensagem prontos).
- **Justificativa:** segue a arquitetura (uma pasta por área, rota `lazy`). Descartado: colocar a página em `app/layout` (layout não deve ter página) ou dentro de `pedidos` (notificações também são de carteira, Meta e landings).
- **Origem:** spec `003-numeros-pedidos` (ADR-007).

### ADR-050 — Novo SMS sem confirmação de dinheiro
- **Decisão:** botão simples com estado de carregamento e toast, sem `ConfirmacaoAcao` nem `Idempotency-Key` (a rota não declara o cabeçalho).
- **Justificativa:** confirmação extra só atrapalha numa ação sem custo. Descartado: confirmação "por garantia".
- **Origem:** spec `003-numeros-pedidos` (ADR-008).

### ADR-051 — Saldo pelo hook gerado; contrato provisório apagado
- **Decisão:** o saldo do cabeçalho, da visão geral e da compra vem de `useObterCarteira` (cliente Orval). `contrato-provisorio.ts` e o teste dele foram apagados, o que encerra a ADR-041 do PRD.
- **Justificativa:** a API publicou `GET /v1/carteira` (spec 004 da API), e o projeto só usa o cliente gerado.
- **Origem:** spec `003-numeros-pedidos` (ADR-009).

### ADR-052 — `ErroApi.faltaCentavos`
- **Decisão:** `ErroApi` lê a extensão `faltaCentavos` do Problem Details de `CARTEIRA_SALDO_INSUFICIENTE` para mostrar "Faltam R$ X".
- **Justificativa:** é o único lugar onde o valor que falta chega ao app.
- **Origem:** spec `003-numeros-pedidos` (ADR-010).

### ADR-053 — Componentes do catálogo estendidos, não recriados
- **Decisão:** `CaixaCodigo` ganhou `rotuloCopiar` e `textoCopiar` (mostra o número formatado e copia o E.164), e a região viva fica sempre no DOM para anunciar número e código. `PainelFlutuante` ganhou `rodape` ("Ver todas" no sino).
- **Justificativa:** a regra é não recriar padrão que existe em `src/compartilhado/ui`.
- **Origem:** spec `003-numeros-pedidos` (ADR-011).

### ADR-054 — Links de notificação só internos
- **Decisão:** `caminhoInterno()` decide a navegação no sino e na página de notificações; link que não é interno (por exemplo `//site.com`) só marca a notificação como lida.
- **Justificativa:** evita redirecionamento aberto a partir de dado vindo da API.
- **Origem:** spec `003-numeros-pedidos` (ADR-012).

### ADR-055 — Erros da compra e do cancelamento dentro da confirmação
- **Decisão:** o erro aparece no próprio `ConfirmacaoAcao`, com "Tentar de novo" usando a mesma `Idempotency-Key`; fechar descarta a chave. Nas recusas de estado (RF20) a confirmação fecha, mostra o `detail` e recarrega o pedido.
- **Justificativa:** repetir com a mesma chave não cobra duas vezes; recusa de estado pede a tela atualizada.
- **Origem:** spec `003-numeros-pedidos` (ADR-013).

### ADR-056 — Ativação na WABA como seção injetada na compra
- **Decisão:** a página de compra recebe a prop `SecaoAtivacaoWaba`; sem ela, o campo `ativacaoWaba` não vai no corpo. Detalha a ADR-004.
- **Justificativa:** a spec 006 do app encaixa a seção sem mexer no envio, e o RF11 fica testável agora.
- **Origem:** spec `003-numeros-pedidos` (ADR-014).

### ADR-057 — Filtros na URL no formato da API
- **Decisão:** `status=A,B` na URL igual ao parâmetro da API; sem ordenação na URL (a API não tem esse parâmetro e ordena do mais novo para o mais antigo). Período inválido mostra erro no campo "Até" e o estado vazio "Período inválido", sem chamar a API.
- **Justificativa:** a URL e a chamada usam o mesmo texto; nada de consulta com período que a API recusaria.
- **Origem:** spec `003-numeros-pedidos` (ADR-015).

### ADR-058 — Saldo insuficiente avisa sem travar a compra
- **Decisão:** a tela mostra "Faltam R$ X", mas o botão "Comprar número" continua habilitado; quem decide é a API.
- **Justificativa:** o saldo na tela pode estar desatualizado (recarga confirmada em outra aba).
- **Origem:** spec `003-numeros-pedidos` (ADR-016).

### ADR-059 — Ajustes ao contrato real da API
- **Decisão:** `PedidoResumo` não tem `janelaExpiraEm`, então a tabela "Em andamento" mostra "Criado em". O cancelamento envia `Idempotency-Key` pela opção `request` do hook (a API exige, o OpenAPI não declara). 400 e 404 no detalhe viram "Pedido não encontrado". O filtro "Criado por" lista até 100 membros (`tamanho` máximo da API). Preço nulo é nível indisponível. Valor negativo usa o hífen do `formatarDinheiro`.
- **Justificativa:** o contrato publicado vale sobre o texto da spec.
- **Origem:** spec `003-numeros-pedidos` (ADR-017).

### ADR-060 — Título da trilha definido pela página
- **Decisão:** `useDefinirTituloRota(titulo)` deixa a página informar o título da trilha enquanto está montada, com prioridade sobre `handle.titulo`. O detalhe usa "Pedido {Nível}", sem o número.
- **Justificativa:** o título depende do pedido carregado, e o `handle` da rota é fixo.
- **Origem:** spec `003-numeros-pedidos` (ADR-018).

### ADR-061 — Detalhes da execução
- **Decisão:** ações do pedido num hook só (`use-acoes-pedido`), sem `use-cancelar-pedido` nem `use-filtros-pedidos` (a página usa `useFiltrosUrl` direto). `CANCELADO` com motivo `CLIENTE` mostra "Pedido cancelado. O valor voltou para o seu saldo.". A célula do `MenuAcoes` na lista para a propagação de clique e teclado, para não abrir o detalhe.
- **Justificativa:** menos arquivos para a mesma regra; o texto cobre um caso que a spec não definiu.
- **Origem:** spec `003-numeros-pedidos` (ADR-019).

### ADR-062 — Recarga em páginas com endereço, não em modal
- **Decisão:** `/carteira/recarga` cria a recarga e `/carteira/recargas/:idRecarga` acompanha o pagamento, com os textos e a ordem do protótipo.
- **Justificativa:** um Pix pendente precisa de endereço para ser retomado ("Continuar pagamento"); um modal perderia o Pix ao fechar.
- **Origem:** spec `004-carteira-recargas` (ADR-001).

### ADR-063 — Termos como primeiro passo da recarga
- **Decisão:** a página de recarga mostra o passo dos Termos enquanto `aceitos` for `false`, e uma versão nova volta ao passo. O texto completo abre em nova aba pela `url` da API.
- **Justificativa:** o aceite acontece quando importa, e a regra fica com a API.
- **Origem:** spec `004-carteira-recargas` (ADR-002).

### ADR-064 — "Simular pagamento" decidido só pelo campo `simulavel`
- **Decisão:** o botão aparece só com `simulavel: true` na recarga. O app não tem variável de ambiente para isso.
- **Justificativa:** uma fonte de verdade, na API, sem risco de um build do app ligar a simulação.
- **Origem:** spec `004-carteira-recargas` (ADR-003).

### ADR-065 — Expiração do Pix pelo relógio, com uma releitura
- **Decisão:** quando a contagem de `expiraEm` termina com a recarga `PENDENTE`, o app relê a recarga uma vez e já mostra "Este Pix expirou".
- **Justificativa:** a API marca `EXPIRADA` numa varredura sem evento SSE, e consulta periódica é proibida.
- **Origem:** spec `004-carteira-recargas` (ADR-004).

### ADR-066 — CSV pelo cliente gerado com resposta `Blob`
- **Decisão:** o `cliente-http.ts` devolve `Blob` quando o `Content-Type` não é JSON, e o CSV do extrato é baixado pela função gerada.
- **Justificativa:** sessão por cookie, `ErroApi` e rastreio continuam iguais para o CSV, sem chamada HTTP à mão.
- **Origem:** spec `004-carteira-recargas` (ADR-005).

### ADR-067 — Recarga com confirmação mesmo sem débito imediato
- **Decisão:** "Gerar Pix" abre a `ConfirmacaoAcao` com o valor e o aviso de não devolução.
- **Justificativa:** mantém um só ciclo de vida para a chave de idempotência e reforça a regra de não devolução.
- **Origem:** spec `004-carteira-recargas` (ADR-006).

### ADR-068 — Atualização das recargas pelo evento da carteira
- **Decisão:** `carteira.atualizada` invalida `/v1/carteira` e `/v1/recargas` inteiros.
- **Justificativa:** o evento não traz o id da recarga, e as consultas de recarga abertas são poucas.
- **Origem:** spec `004-carteira-recargas` (ADR-007).

### ADR-069 — Regras e componentes compartilhados extraídos da carteira
- **Decisão:** `erroDoPeriodo` (366 dias) fica em `compartilhado/utilitarios/datas.ts` e vale para pedidos e extrato. `CaixaCodigo` ganha a opção `compacto`, `SeloStatusRecarga` fica em `compartilhado/ui`, e `baixarArquivo` e `urlExternaSegura` viram utilitários.
- **Justificativa:** uma regra só para o mesmo limite da API; o painel da Cronn e outras telas reutilizam o selo e os utilitários.
- **Origem:** spec `004-carteira-recargas` (ADR-008).

### ADR-070 — CSV pela função gerada dentro de uma mutação
- **Decisão:** a exportação usa `useMutation` com `exportarExtratoCsv` e `Accept: text/csv`, confere o `Blob` em tempo de execução e não guarda o resultado no cache.
- **Justificativa:** exportar é ação do usuário, e o OpenAPI ainda tipa a resposta como `void`.
- **Origem:** spec `004-carteira-recargas` (ADR-009).

### ADR-071 — Ajustes da carteira ao contrato real da API
- **Decisão:** nomes do OpenAPI (`CarteiraResumo`, `RecargaStatus`, `LancamentoTipo`). `pix` e `expiraEm` são anuláveis, `simular-pagamento` envia `{}`, `Idempotency-Key` vai pelas opções da requisição, o filtro de status das recargas é de escolha única, e o link dos Termos aceita `http` (local) enquanto `linkPagamento` exige `https`.
- **Justificativa:** o contrato publicado vale sobre o texto da spec.
- **Origem:** spec `004-carteira-recargas` (ADR-010).

### ADR-072 — Detalhes de tela da carteira
- **Decisão:** valores sugeridos só dentro dos limites da API. A caixa dos Termos fica presa à versão. O valor é validado ao sair do campo e ao clicar em "Gerar Pix". O selo do Pix vencido mostra "Expirada". "Nova recarga" exige `carteira:recarregar`. Os filtros usam `useFiltrosUrl` direto.
- **Justificativa:** casos que a spec não definiu, resolvidos pela API e pelo protótipo.
- **Origem:** spec `004-carteira-recargas` (ADR-011).

### ADR-073 — Segredo de chave e webhook mostrado uma vez, sem cache
- **Decisão:** as mutações que criam chave, criam webhook e rotacionam segredo usam `gcTime: 0`. O `DialogoSegredoUnico` lê o `data` da mutação e, ao fechar, chama `reset()` antes de invalidar a lista. Nunca há `setQueryData` com o valor.
- **Justificativa:** o segredo some da memória do app quando o diálogo fecha (RF-API-03 e skill `seguranca`).
- **Origem:** spec `005-organizacao-integracoes` (ADR-005).

### ADR-074 — Entregas de webhook atualizadas por botão
- **Decisão:** botão "Atualizar" na lista de entregas e invalidação depois de testar e de reenviar, sem `refetchInterval`.
- **Justificativa:** a API não publica evento SSE de entrega, e consulta periódica gasta o limite sem requisito de tempo real.
- **Origem:** spec `005-organizacao-integracoes` (ADR-006).

### ADR-075 — Corpo da entrega como texto pré-formatado
- **Decisão:** o corpo aparece como texto mono do React, indentado quando é JSON válido e como veio quando não é.
- **Justificativa:** legível para o integrador e sem risco de injeção, sem dependência nova.
- **Origem:** spec `005-organizacao-integracoes` (ADR-007).

### ADR-076 — Detalhes de tela das integrações
- **Decisão:** as tentativas aparecem na gaveta com `LinhaDoTempo`, e o corpo tem o botão "Copiar corpo". "Reenviar" fica escondido para `PENDENTE`. Os erros das ações vão em toast. O interruptor "Ativo" grava a resposta do `PATCH`. Remover apaga a consulta do detalhe antes de navegar. A aba fica na URL (`?aba=chaves|webhooks`). Os mapas de domínio ficam em `funcionalidades/organizacao/dominio/integracoes.ts`.
- **Justificativa:** o axe recusou a tabela com rolagem na gaveta de 440 px, e a API responde 409 ao reenviar uma entrega pendente.
- **Origem:** spec `005-organizacao-integracoes` (ADR-009).

### ADR-077 — Ajustes das integrações ao contrato real da API
- **Decisão:** o reenvio trata 409 `WEBHOOK_ENTREGA_EM_ANDAMENTO` e 422 `WEBHOOK_INATIVO`. As listas de chaves e webhooks não têm paginação (`{ itens }`). As tentativas vêm de `historicoTentativas`. O limite de 2048 da URL fica com a API.
- **Justificativa:** o contrato publicado vale sobre o texto da spec.
- **Origem:** spec `005-organizacao-integracoes` (ADR-010).

### ADR-078 — `/organizacao/api` com chaves e webhooks (substitui a ADR-034)
- **Decisão:** `/organizacao/api` tem as abas "Chaves de API" e "Webhooks". A rota `organizacao/api/webhooks/:idWebhook` é registrada atrás da guarda de 2FA, e o "em breve" sai.
- **Justificativa:** a spec 009 da API publicou as rotas que bloqueavam a spec 005.
- **Origem:** spec `005-organizacao-integracoes` (ADR-011).

### ADR-079 — Operador vê as telas da Meta
- **Decisão:** `permissoes.ts` e a tabela de rotas liberam `ADMIN` e `OPERADOR` em `/integracoes/*`. As ações de gestão continuam exigindo `meta:gerenciar`.
- **Justificativa:** o Operador precisa saber quais WABAs estão disponíveis e por quê.
- **Origem:** spec `006-meta-waba` (ADR-001).

### ADR-080 — SDK do Facebook carregado só no clique (substituída pela ADR-111)
- **Decisão:** o script `connect.facebook.net` é inserido só no clique de "Conectar conta Meta" ou "Reautorizar". A CSP do nginx libera `connect.facebook.net` (script), `www.facebook.com` e `web.facebook.com` (frame) e `*.facebook.com` (connect).
- **Justificativa:** quem não conecta BM nunca baixa o SDK.
- **Origem:** spec `006-meta-waba` (ADR-002).

### ADR-081 — Ouvinte do Embedded Signup antes de abrir a janela (substituída pela ADR-111)
- **Decisão:** o ouvinte de `message` é registrado antes de `FB.login`, aceita só as origens da Meta e o tipo `WA_EMBEDDED_SIGNUP`, e é removido ao terminar.
- **Justificativa:** segue o fluxo documentado da Meta, e validar origem e tipo impede que outra página injete dados.
- **Origem:** spec `006-meta-waba` (ADR-003).

### ADR-082 — Gestão de BMs montada no cliente
- **Decisão:** o app lista as BMs e consulta o detalhe de cada uma em paralelo para montar a tabela.
- **Justificativa:** uma organização tem poucas BMs, e só rotas existentes são usadas.
- **Origem:** spec `006-meta-waba` (ADR-004).

### ADR-083 — Ativação WABA da compra dentro de `pedidos`
- **Decisão:** a seção da compra, o cartão de acompanhamento, o diálogo do PIN e os rótulos ficam em `funcionalidades/pedidos/componentes/ativacao-waba/`, ligados pela prop `SecaoAtivacaoWaba`.
- **Justificativa:** mantém a fronteira entre funcionalidades sem mover regra da Meta para `compartilhado`.
- **Origem:** spec `006-meta-waba` (ADR-005).

### ADR-084 — Cartão de ativação só com `meta:ler`
- **Decisão:** o cartão e a consulta da ativação só existem com `meta:ler` na organização ativa.
- **Justificativa:** evita um 403 previsível e respeita a permissão.
- **Origem:** spec `006-meta-waba` (ADR-006).

### ADR-085 — Sincronizar BM com espera local de 60 s
- **Decisão:** depois do 202, a ação fica desabilitada por 60 s naquela BM, e a BM é invalidada no evento SSE `meta.bm_sincronizada`, publicado pela API no fim da sincronização.
- **Justificativa:** evita cliques repetidos sem consulta periódica.
- **Origem:** spec `006-meta-waba` (ADR-007).

### ADR-086 — PIN da ativação lido por mutação, sem cache
- **Decisão:** "Ver PIN" confirma e abre um `Modal`. A leitura usa `useMutation` com `gcTime: 0` e `reset()` ao fechar.
- **Justificativa:** o PIN não fica no cache, e o SSE não relê o PIN (cada leitura gera auditoria).
- **Origem:** spec `006-meta-waba` (ADR-008).

### ADR-087 — Detalhes de tela da Meta
- **Decisão:** Admin sem 2FA vê o botão desabilitado com o link da 2FA. Com a integração desativada, o app lê só a configuração. A recusa da ativação na compra aparece no cartão da WABA. 400 e 404 no detalhe da BM viram "Conta Meta não encontrada". A Gestão de BMs tem a coluna "Números".
- **Justificativa:** casos que a spec não definiu, resolvidos pelas regras da API.
- **Origem:** spec `006-meta-waba` (ADR-009).

### ADR-088 — Ajustes da Meta ao contrato real
- **Decisão:** a falha da ativação vem de `status: FALHOU` com `etapas.falhouEm`. O nome da BM da WABA vem de `GET /v1/meta/bms`. O destino das notificações vem do `link` da API. O critério integrado segue o RF02 (o Operador não vê o botão).
- **Justificativa:** o contrato publicado vale sobre o texto da spec.
- **Origem:** spec `006-meta-waba` (ADR-010).

### ADR-089 — Plataforma: escrita por permissão, Suporte só leitura
- **Decisão:** rota e menu por perfil (`permissoes.ts`). Cada botão de escrita depende de `plataforma:configurar`, `plataforma:financeiro` ou `plataforma:moderar` em `usuario.permissoesPlataforma`, e o Suporte não vê os botões.
- **Justificativa:** é a mesma regra do resto do app: o perfil abre a tela, a permissão habilita a ação.
- **Origem:** spec `008-painel-plataforma` (ADR-001).

### ADR-090 — Sem `/plataforma/ajustes`; ações no contexto
- **Decisão:** o ajuste fica no detalhe da organização, o estorno no detalhe do pedido, e o histórico na auditoria filtrada por `carteira.ajuste_manual` e `carteira.estorno_manual`.
- **Justificativa:** a ação acontece onde o Super Admin já está olhando, com os dados de contexto.
- **Origem:** spec `008-painel-plataforma` (ADR-002).

### ADR-091 — Credenciais de provedor só de escrita
- **Decisão:** o formulário usa `EntradaSenha` sempre vazio e envia `{ credenciais: { credencial, segredoWebhook? } }`. A tela nunca mostra o segredo.
- **Justificativa:** segue o contrato sem inventar campos e sem expor segredo.
- **Origem:** spec `008-painel-plataforma` (ADR-003).

### ADR-092 — Cotação do dólar com até 4 casas
- **Decisão:** o app aceita até 4 casas decimais, digitadas com vírgula e enviadas como texto com ponto.
- **Justificativa:** é o que a rota chamada aceita.
- **Origem:** spec `008-painel-plataforma` (ADR-004).

### ADR-093 — Redirecionar os caminhos `/admin` das notificações
- **Decisão:** rotas de redirecionamento no app, com as mesmas guardas. `/admin/recargas/:id` leva a `/plataforma/recargas?status=EM_ANALISE&destaque=:id`.
- **Justificativa:** o link das notificações funciona sem esperar mudança na API.
- **Origem:** spec `008-painel-plataforma` (ADR-005 e ADR-006).

### ADR-094 — Painel da plataforma sem gráfico
- **Decisão:** cartões de métrica e tabela de provedores, com período padrão de 30 dias editável na URL.
- **Justificativa:** mostra o que a API devolve, sem dependência nova de gráfico.
- **Origem:** spec `008-painel-plataforma` (ADR-007).

### ADR-095 — Confirmar antes de mudar preço, cotação ou desativar provedor
- **Decisão:** `ConfirmacaoAcao` com o valor atual e o novo antes de salvar. Ativar e mudar a prioridade salvam direto.
- **Justificativa:** um zero a mais no preço afeta todos os clientes.
- **Origem:** spec `008-painel-plataforma` (ADR-008).

### ADR-096 — Detalhes da execução do painel
- **Decisão:** `useBuscaAdiada` (400 ms). `TabelaDados` com `linhaDestacada`. Peças da 2FA obrigatória em `compartilhado/dominio/dois-fatores.ts`. Ajuste, estorno e preço com a `Idempotency-Key` nascendo na confirmação e reaproveitada só depois de um 5xx. Credenciais com `gcTime: 0`. `status-landing.ts` criado conforme a spec 007.
- **Justificativa:** uma requisição por busca, sem segredo em cache, sem importar de `app/` e sem mapas duplicados.
- **Origem:** spec `008-painel-plataforma` (ADR-009).

### ADR-097 — Ajustes do painel ao contrato real
- **Decisão:** sem `saldoBaixo` (o app mostra o saldo e a hora da leitura) e sem filtro `provedorId`. O provedor é endereçado pelo `identificador`. A faixa de preço é de 100 a 100 000 centavos. O período do painel vai em `[de, ate)` ISO, em São Paulo.
- **Justificativa:** o contrato publicado vale sobre a spec (ADR-011 a ADR-014 da spec 010 da API).
- **Origem:** spec `008-painel-plataforma` (ADR-010).

### ADR-098 — Landing: uma seção por etapa, salva com `PATCH` parcial
- **Decisão:** cada etapa é um formulário próprio que salva só `dados.{secao}`; a etapa atual fica na URL (`?etapa=`).
- **Justificativa:** o cliente não perde trabalho ao fechar a aba, e o erro de uma seção não trava as outras.
- **Origem:** spec `007-landings` (ADR-001).

### ADR-099 — Prévia da landing só pela API, num `iframe`
- **Decisão:** a prévia é a URL de `POST /v1/landings/{id}/previa` num `iframe` com `sandbox=""`, com Desktop/Mobile e "Abrir em nova aba"; não há prévia ao vivo no app.
- **Justificativa:** uma só fonte de renderização: o cliente vê exatamente o que será publicado.
- **Origem:** spec `007-landings` (ADR-002).

### ADR-100 — Miniaturas de imagem apontando para a API
- **Decisão:** elemento `img` com `src` na rota autenticada `GET .../imagens/{imagemId}/conteudo`; o cookie `SameSite=Lax` vai porque app e API são o mesmo site.
- **Justificativa:** as imagens ficam em bucket privado, sem URL pública nem pré-assinada.
- **Origem:** spec `007-landings` (ADR-003).

### ADR-101 — CSP com `LANDING_ORIGEM` e origem da API
- **Decisão:** nova variável de implantação `LANDING_ORIGEM` no nginx (`frame-src ${LANDING_ORIGEM}`) e `img-src 'self' data: ${API_URL}`. Local: `http://*.lp.localhost:3333`; produção: `https://*.lp.cronn.dev`.
- **Justificativa:** a mesma imagem Docker serve qualquer ambiente.
- **Origem:** spec `007-landings` (ADR-004).

### ADR-102 — `FormData` passa pelo mutator sem `Content-Type` forçado
- **Decisão:** o envio de imagem usa o `cliente-http.ts`, que deixa o navegador definir o `boundary`; um teste cobre o caso.
- **Justificativa:** um mutator para tudo, sem `fetch` à mão.
- **Origem:** spec `007-landings` (ADR-005).

### ADR-103 — Pré-validação de imagem só por tipo e tamanho
- **Decisão:** o app recusa antes do envio só tipo (JPEG, PNG, WebP) e tamanho acima de 5 MB; dimensões e conteúdo ficam com a API.
- **Justificativa:** evita enviar arquivo grande para receber erro, sem duplicar a regra completa.
- **Origem:** spec `007-landings` (ADR-006).

### ADR-104 — Sem "retirar do ar" pelo cliente
- **Decisão:** o app oferece "Excluir" só em `RASCUNHO` e `VENCIDA`; a retirada fica no painel da plataforma.
- **Justificativa:** a API só permite isso, e não se inventa rota.
- **Origem:** spec `007-landings` (ADR-007).

### ADR-105 — Publicar e renovar landing usam o mesmo modal de prazo
- **Decisão:** um `modal-prazo-landing` para 24, 48 ou 72 h, com a confirmação de "não garante aprovação" obrigatória em publicar e como aviso em renovar.
- **Justificativa:** uma forma só de mostrar preço e saldo.
- **Origem:** spec `007-landings` (ADR-008).

### ADR-106 — Componentes compartilhados para landings
- **Decisão:** o selo de status da landing e o atalho de recarga vão para `compartilhado/ui`. O `Stepper` ganha `aoSelecionar` opcional. O `aplicarErrosDosCampos` e o `mensagensPorCampo` aceitam campos aninhados.
- **Justificativa:** a regra de lint proíbe uma funcionalidade importar outra, e a API devolve erros com o caminho do campo aninhado.
- **Origem:** spec `007-landings` (ADR-009).

### ADR-107 — Detalhes de tela das landings
- **Decisão:** alteração não salva segurada pelo `useBlocker`. O modal de prazo fecha antes da confirmação de pagamento, e `LANDING_INCOMPLETA` volta com a lista do que falta. Segmento em texto livre. Slug com "Salvar endereço". "Publicar" só em `RASCUNHO`.
- **Justificativa:** sem dois modais ao mesmo tempo nem perda do que foi digitado; a API não tem lista de segmentos e recusa publicar fora do rascunho.
- **Origem:** spec `007-landings` (ADR-010).

### ADR-108 — Ajustes das landings ao contrato real
- **Decisão:** o motivo do slug vem como código e é traduzido. A retirada mostra só o aviso fixo. O `PATCH` da identidade visual reenvia o logotipo e a galeria atuais. Erros e pendências são aceitos nos dois formatos de caminho.
- **Justificativa:** o contrato publicado vale sobre o texto da spec.
- **Origem:** spec `007-landings` (ADR-011).

### ADR-109 — Autorização da extensão sempre com um clique
- **Decisão:** abrir `/extensao/conectar` nunca autoriza sozinho, mesmo que o cliente já tenha autorizado antes; o foco começa no título, não no botão.
- **Justificativa:** qualquer site consegue abrir a página no navegador do cliente; o clique prova a intenção e mostra a organização certa.
- **Origem:** spec `010-conectar-extensao` (ADR-001).

### ADR-110 — O app confere o endereço de retorno da extensão
- **Decisão:** só navega para `https://<id da extensão que pediu>.chromiumapp.org`, sem usuário, senha ou porta, mesmo vindo da API.
- **Justificativa:** segunda barreira contra redirecionamento aberto, porque o endereço leva um código.
- **Origem:** spec `010-conectar-extensao` (ADR-002).

### ADR-111 — Login da Meta em página inteira, sem SDK (substitui as ADR-080 e ADR-081)
- **Decisão:** a API monta a URL do Login do Facebook para Empresas, o app navega para ela e a tela Contas Meta recebe `code` e `state`, limpa a URL e os envia à API. O SDK, o ouvinte e as origens da Meta na CSP saem.
- **Justificativa:** conecta várias BMs sem pedir número, pelo fluxo documentado para token de usuário, e sem script de terceiro.
- **Origem:** spec `006-meta-waba` (ADR-011).

### ADR-112 — Saúde `BLOCKED` é "Sem envio de mensagens", com o motivo da Meta
- **Decisão:** o rótulo deixa de ser "Bloqueada"; o detalhe da BM e a compra mostram os motivos que a Meta informa, e a compra com essa WABA continua permitida.
- **Justificativa:** o valor fala de envio de mensagens, não de banimento, e o cliente vê o que resolver.
- **Origem:** spec `006-meta-waba` (ADR-012).

### ADR-113 — Criar WABA é na Meta, por link com passos
- **Decisão:** toda BM conectada, com ou sem WABA, oferece um link para a tela de contas do WhatsApp dela na Meta, os passos da criação sem número próprio e "Sincronizar"; o app não abre o Embedded Signup.
- **Justificativa:** a Meta não documenta criação de WABA por API, e o Embedded Signup começa pelo número.
- **Origem:** spec `006-meta-waba` (ADR-013).

## Questões em aberto

- As listadas no PRD do produto.
