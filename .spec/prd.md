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

## Questões em aberto

- As listadas no PRD do produto.
