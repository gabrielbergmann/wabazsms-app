# Spec 008 — Painel da plataforma

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), da spec 010 da API
> (`../wabazsms-api/.spec/specs/010-administracao-plataforma.md`), com apoio das specs 005
> (provedores), 004 (carteira) e 008 (landings) da API, e das skills de `.agents/skills/`.
> Escrita sem rodada de perguntas, a pedido do Gabriel (02/12/2026, 23h58: "não é para me
> perguntar nada"): as decisões que faltavam foram tomadas pela recomendação técnica mais
> simples e estão registradas como ADRs.

| Campo | Valor |
|-------|-------|
| ID | 008 |
| Slug | `painel-plataforma` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-08 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Dar à equipe da Cronn (Super Admin e Suporte) uma área própria no app para acompanhar
receita, margem, pedidos e a saúde dos provedores; configurar provedores, preços e cotação do
dólar; atender clientes consultando organizações, usuários, pedidos, recargas, landings e a
auditoria; e, só para o Super Admin, bloquear contas, ajustar saldo, estornar pedidos e
retirar landings, sempre com motivo (RF-ADM-01 a RF-ADM-06 do PRD).

## Contexto

A spec 010 da API entrega o módulo `plataforma` com rotas em `/v1/plataforma/*`, leitura
para `SUPER_ADMIN` e `SUPORTE` e escrita só para `SUPER_ADMIN`, 2FA obrigatória para os dois
perfis, motivo em toda ação sensível e auditoria de toda escrita. A spec 005 da API define o
que cada provedor devolve (ativo, prioridade, credencial configurada, retirada, saldo, taxa
de entrega, resumo de 7 dias) e a cotação do dólar.

A spec 001 do app reservou `/plataforma`, `/plataforma/organizacoes`, `/plataforma/pedidos`,
`/plataforma/provedores`, `/plataforma/precos` e `/plataforma/ajustes` com "Em construção" e
leva o usuário só da plataforma de `/` para `/plataforma`. A spec 002 do app gera o cliente
Orval, cria a guarda `exigirSegundoFator` (aplicada a `/plataforma/*`) e expõe
`usuario.permissoesPlataforma` vindo de `GET /v1/sessao`. As specs 003 e 004 do app criam os
mapas `status-pedido.ts`, `nivel.ts`, `status-recarga.ts` e `tipo-lancamento.ts`, reusados
aqui. A spec 007 do app cria `status-landing.ts`.

As notificações da API para a equipe apontam para `/admin/recargas/:id`
(`pagamentos.recarga_em_analise`) e `/admin/provedores` (`provedores.saldo_baixo`,
`provedores.retirado`), caminhos que o app não tem; esta spec cria redirecionamentos.

## Escopo

**Dentro do escopo**

- Painel com métricas financeiras, pedidos, recargas, provedores e cotação por período.
- Provedores: lista, ativar e desativar, prioridade, credenciais (só escrita), pedido de
  atualização de saldo.
- Preços: preço por nível, preço da landing por prazo e cotação do dólar.
- Organizações: lista, detalhe, extrato da carteira, bloquear e desbloquear, ajuste de saldo.
- Usuários: lista, detalhe, bloquear e desbloquear.
- Pedidos: lista global com filtros, detalhe, estorno.
- Recargas: lista global com filtros.
- Landings: lista global, detalhe, retirar do ar.
- Auditoria: lista com filtros.
- Botões de escrita exibidos por permissão; Suporte vê tudo só para leitura.
- Redirecionamentos `/admin/provedores` e `/admin/recargas/:id`.
- Saída de `/plataforma/ajustes` da tabela de rotas da 001.

**Fora do escopo**

- Geração do token do webhook da OnlineSim e edição da configuração não secreta do provedor:
  a spec 010 da API não expõe rota (lacuna).
- Detalhe de recarga da plataforma e filtro por id: a API não oferece (lacuna; ADR-006).
- Exportar CSV das listagens globais (a API não oferece).
- Gráficos de série temporal no painel (a API devolve totais do período, não séries).
- Criar organização ou usuário pela plataforma, impersonar cliente, mudar perfil de
  plataforma de alguém (não há rota).
- Evento SSE da plataforma (a API não publica; a tela recarrega ao abrir e ao agir).
- Teste e2e obrigatório (decisão transversal: 005 a 008 só Vitest).

## Histórias de usuário

- **HU01** — Como Super Admin ou Suporte, quero ver receita, margem, pedidos e saúde dos
  provedores num período, para saber como a operação está.
- **HU02** — Como Super Admin, quero ativar, desativar, priorizar e cadastrar credenciais dos
  provedores e pedir a atualização do saldo, para manter o roteamento funcionando.
- **HU03** — Como Super Admin, quero definir o preço de cada nível, o preço da landing por
  prazo e a cotação do dólar, para controlar a margem.
- **HU04** — Como Super Admin ou Suporte, quero encontrar organizações, usuários, pedidos,
  recargas e landings de qualquer cliente, para atender e investigar.
- **HU05** — Como Super Admin, quero bloquear e desbloquear organizações e usuários com
  motivo, para conter abuso ou conta comprometida.
- **HU06** — Como Super Admin, quero ajustar o saldo de uma organização e estornar um pedido
  com motivo, para resolver exceções financeiras.
- **HU07** — Como Super Admin, quero retirar do ar uma landing com motivo, para tirar conteúdo
  impróprio do ar.
- **HU08** — Como Super Admin ou Suporte, quero consultar a auditoria com filtros, para saber
  quem fez o quê e quando.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Super Admin (`SUPER_ADMIN`) | Tem `plataforma:ler`, `plataforma:configurar`, `plataforma:financeiro` e `plataforma:moderar`: lê e escreve. |
| Suporte (`SUPORTE`) | Tem só `plataforma:ler`: vê tudo, sem botões de escrita. |
| Perfis de organização | Não veem a área (rota e menu ocultos; a API responde 403 `PLATAFORMA_ACESSO_NEGADO`). |
| API `wabazsms-api` (spec 010) | Decide permissão, valida, audita e grava. |

## Requisitos Funcionais (EARS)

Acesso e navegação

- **RF01** (HU01–HU08) — O app DEVE exibir a área `/plataforma/*` e o menu "Plataforma"
  só para usuários com perfil de plataforma `SUPER_ADMIN` ou `SUPORTE`, com as entradas
  Painel, Provedores, Preços, Organizações, Usuários, Pedidos, Recargas, Landings e
  Auditoria. _(ubíquo)_
- **RF02** (HU01–HU08) — ENQUANTO o usuário de plataforma não tiver a verificação em duas
  etapas ativa, a guarda `exigirSegundoFator` (spec 002 do app) DEVE levar qualquer rota
  `/plataforma/*` para `/conta/seguranca?obrigatoria=1` com o parâmetro `voltar` igual ao
  caminho pedido. _(estado)_
- **RF03** (HU01–HU08) — SE a API responder 403 `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO` ou
  `ACESSO_SEGUNDO_FATOR_OBRIGATORIO`, ENTÃO o app DEVE mostrar o `detail` com o botão "Ativar
  verificação em duas etapas"; SE responder `PLATAFORMA_ACESSO_NEGADO` ou
  `PLATAFORMA_SOMENTE_LEITURA`, ENTÃO DEVE mostrar o `detail` num `Aviso` com o rastreio.
  _(indesejado)_
- **RF04** (HU02–HU07) — O app DEVE exibir cada botão de escrita só quando
  `usuario.permissoesPlataforma` tiver a permissão da ação: `plataforma:configurar`
  (provedores, preços, cotação), `plataforma:financeiro` (ajuste de saldo, estorno) e
  `plataforma:moderar` (bloquear, desbloquear, retirar landing). _(ubíquo)_
- **RF05** (HU02) — QUANDO o usuário abrir `/admin/provedores`, o app DEVE levar a
  `/plataforma/provedores`; QUANDO abrir `/admin/recargas/:id`, DEVE levar a
  `/plataforma/recargas?status=EM_ANALISE&destaque=:id`. _(evento)_

Painel

- **RF06** (HU01) — O app DEVE exibir em `/plataforma` os dados de
  `GET /v1/plataforma/painel?de&ate` para o período escolhido (padrão: últimos 30 dias, no
  fuso `America/Sao_Paulo`): receita de pedidos, receita de landings, estornos, receita
  líquida, custo dos provedores, margem em reais e em percentual, ajustes a crédito e a
  débito, pedidos por situação final, quantidade e valor de recargas. _(ubíquo)_
- **RF07** (HU01) — O app DEVE listar no painel cada provedor com nome, situação (ativo,
  inativo ou fora do roteamento até um horário), tentativas, sucessos, taxa de entrega, tempo
  médio até o código, custo e saldo com a hora da leitura; ONDE `saldoBaixo` for `true`, DEVE
  marcar o saldo com selo de alerta e texto "Saldo baixo". _(ubíquo/opcional)_
- **RF08** (HU01, HU03) — ENQUANTO `cotacaoDolar.desatualizada` for `true`, o app DEVE exibir
  no painel um `Aviso` de alerta "A cotação do dólar está desatualizada." com link para
  `/plataforma/precos`. _(estado)_
- **RF09** (HU01) — SE a API responder `PLATAFORMA_PERIODO_INVALIDO`, ENTÃO o app DEVE mostrar
  o `detail` junto do filtro de período. _(indesejado)_

Provedores

- **RF10** (HU02) — O app DEVE listar em `/plataforma/provedores` os provedores de
  `GET /v1/plataforma/provedores` com nome, código, ativo, prioridade, credencial configurada
  (sim ou não), retirada (até quando e motivo), saldo com moeda, valor em reais e hora da
  leitura, taxa de entrega e resumo de 7 dias. _(ubíquo)_
- **RF11** (HU02) — QUANDO o Super Admin mudar o interruptor de ativo ou salvar a prioridade
  (1 a 100) de um provedor, o app DEVE chamar `PATCH /v1/plataforma/provedores/{id}` só com o
  campo alterado e atualizar a linha com a resposta. _(evento)_
- **RF12** (HU02) — QUANDO o Super Admin enviar o formulário de credenciais, o app DEVE chamar
  `PUT /v1/plataforma/provedores/{id}/credenciais` com os campos preenchidos, limpar os campos
  após a resposta e exibir só "Credenciais configuradas em" com a data devolvida; o formulário
  NUNCA DEVE vir preenchido nem exibir credencial gravada. _(evento)_
- **RF13** (HU02) — QUANDO o Super Admin escolher "Atualizar saldo", o app DEVE chamar
  `POST /v1/plataforma/provedores/{id}/saldo/atualizar`, exibir o toast "Atualização do saldo
  solicitada" e recarregar a lista uma vez 5 s depois. _(evento)_
- **RF14** (HU02) — SE a API responder `PROVEDORES_CREDENCIAL_AUSENTE`,
  `PROVEDORES_CONFIGURACAO_INVALIDA` ou `PLATAFORMA_PROVEDOR_NAO_ENCONTRADO`, ENTÃO o app DEVE
  desfazer a mudança na tela e mostrar o `detail`. _(indesejado)_

Preços e cotação

- **RF15** (HU03) — O app DEVE exibir em `/plataforma/precos` três cartões: preços por nível
  (`GET /v1/plataforma/precos-niveis`, com "Preço padrão" quando `precoCentavos` for nulo),
  preços da landing por prazo (`GET /v1/plataforma/precos-landing`) e cotação do dólar
  (`GET /v1/plataforma/cotacao-dolar`), cada item com quem alterou e quando. _(ubíquo)_
- **RF16** (HU03) — QUANDO o Super Admin salvar o preço de um nível ou de um prazo de landing,
  depois de confirmar o valor antigo e o novo na `ConfirmacaoAcao`, o app DEVE chamar
  `PUT /v1/plataforma/precos-niveis/{nivel}` ou `PUT /v1/plataforma/precos-landing/{prazoHoras}`
  com `{ precoCentavos }` entre 1 e 100000; QUANDO escolher "Voltar ao preço padrão" num nível,
  DEVE chamar `DELETE /v1/plataforma/precos-niveis/{nivel}`. _(evento)_
- **RF17** (HU03) — QUANDO o Super Admin salvar a cotação, o app DEVE validar o valor entre
  1 e 20 com até 4 casas decimais e a data de referência, confirmar, e chamar
  `PUT /v1/plataforma/cotacao-dolar` com `{ valor, referenciaEm }`, com `valor` em texto com
  ponto decimal. _(evento)_
- **RF18** (HU03) — SE a API responder `PLATAFORMA_PRECO_INVALIDO` ou
  `PLATAFORMA_COTACAO_INVALIDA`, ENTÃO o app DEVE mostrar o `detail` no campo. _(indesejado)_

Organizações e usuários

- **RF19** (HU04) — O app DEVE listar em `/plataforma/organizacoes` as organizações de
  `GET /v1/plataforma/organizacoes` com busca e filtro de status na URL, paginadas no
  servidor. _(ubíquo)_
- **RF20** (HU04) — O app DEVE exibir em `/plataforma/organizacoes/:id` os dados de
  `GET /v1/plataforma/organizacoes/{id}` (documento já mascarado pela API, status, saldo) e o
  extrato de `GET /v1/plataforma/organizacoes/{id}/carteira/lancamentos` com filtros de tipo e
  período, com atalhos para os pedidos, recargas e landings da organização (listas globais
  filtradas por `organizacaoId`). _(ubíquo)_
- **RF21** (HU06) — QUANDO o Super Admin confirmar um ajuste de saldo, o app DEVE chamar
  `POST /v1/plataforma/organizacoes/{organizacaoId}/carteira/ajustes` com
  `{ valorCentavos, motivo }` (crédito positivo, débito negativo, nunca zero; motivo de 10 a
  500 caracteres) e `Idempotency-Key`, e com sucesso invalidar o detalhe e o extrato e exibir
  o saldo resultante. _(evento)_
- **RF22** (HU06) — SE o ajuste for recusado com `PLATAFORMA_AJUSTE_ACIMA_DO_LIMITE`,
  `CARTEIRA_SALDO_INSUFICIENTE` (débito maior que o saldo) ou
  `PLATAFORMA_MOTIVO_OBRIGATORIO`, ENTÃO o app DEVE mostrar o `detail` no modal sem fechá-lo.
  _(indesejado)_
- **RF23** (HU04) — O app DEVE listar em `/plataforma/usuarios` os usuários de
  `GET /v1/plataforma/usuarios` com busca, status e perfil de plataforma na URL, e exibir o
  detalhe em `/plataforma/usuarios/:id` por `GET /v1/plataforma/usuarios/{id}`. _(ubíquo)_
- **RF24** (HU05) — QUANDO o Super Admin confirmar bloquear ou desbloquear uma organização ou
  um usuário, informando o motivo (10 a 500 caracteres), o app DEVE chamar a rota
  `.../bloquear` ou `.../desbloquear` correspondente com `{ motivo }` e atualizar o detalhe com
  a resposta. _(evento)_
- **RF25** (HU05) — SE a API responder `PLATAFORMA_USUARIO_PROTEGIDO`, ENTÃO o app DEVE
  mostrar o `detail` (por exemplo, o próprio usuário ou o último Super Admin). _(indesejado)_

Pedidos, recargas e landings

- **RF26** (HU04) — O app DEVE listar em `/plataforma/pedidos` os pedidos de
  `GET /v1/plataforma/pedidos` com filtros de organização, status, nível, provedor e período
  na URL, e colunas organização, nível, status, preço, capturado, estornado, custo, margem,
  provedor final, tentativas e datas. _(ubíquo)_
- **RF27** (HU04) — O app DEVE exibir em `/plataforma/pedidos/:id` o detalhe de
  `GET /v1/plataforma/pedidos/{id}`, sem código nem texto de SMS (a API não devolve).
  _(ubíquo)_
- **RF28** (HU06) — ONDE o pedido tiver valor capturado maior que o já estornado, o app DEVE
  oferecer "Estornar" ao Super Admin com o valor máximo sugerido (capturado menos estornado) e,
  ao confirmar, chamar
  `POST /v1/plataforma/organizacoes/{organizacaoId}/pedidos/{pedidoId}/estornos` com
  `{ valorCentavos, motivo }` e `Idempotency-Key`, invalidando o detalhe e a lista. _(opcional)_
- **RF29** (HU06) — SE a API responder `PLATAFORMA_ESTORNO_INVALIDO`, ENTÃO o app DEVE mostrar
  o `detail` (que traz o máximo estornável) no campo de valor. _(indesejado)_
- **RF30** (HU04) — O app DEVE listar em `/plataforma/recargas` as recargas de
  `GET /v1/plataforma/recargas` com filtros de organização, status e período na URL; ONDE a
  URL tiver `destaque`, DEVE realçar a linha da recarga com esse id quando ela estiver na
  página e, se não estiver, exibir um `Aviso` informativo com o id. _(ubíquo/opcional)_
- **RF31** (HU04, HU07) — O app DEVE listar em `/plataforma/landings` as landings de
  `GET /v1/plataforma/landings` com filtros de organização, status e slug, e exibir o detalhe
  em `/plataforma/landings/:id` com o conteúdo, as publicações e o endereço. _(ubíquo)_
- **RF32** (HU07) — QUANDO o Super Admin confirmar "Retirar do ar" com motivo, o app DEVE
  chamar `POST /v1/plataforma/landings/{id}/retirar` com `{ motivo }` e atualizar o detalhe.
  _(evento)_

Auditoria

- **RF33** (HU08) — O app DEVE listar em `/plataforma/auditoria` os registros de
  `GET /v1/plataforma/auditoria` com filtros de ação, organização, ator, tipo e id do recurso e
  período na URL, e abrir cada registro numa `Gaveta` com todos os campos devolvidos. _(ubíquo)_

Comum

- **RF34** (HU04) — SE uma rota de detalhe responder 404 (`PLATAFORMA_*_NAO_ENCONTRADO` ou
  `PLATAFORMA_LANDING_NAO_ENCONTRADA`), ENTÃO o app DEVE exibir o estado vazio "Não
  encontrado" com o caminho de volta à lista. _(indesejado)_
- **RF35** (HU04) — O app DEVE exibir valores em reais a partir de centavos, percentuais a
  partir de pontos-base com duas casas ("50,88%") e datas em `America/Sao_Paulo`. _(ubíquo)_

## Requisitos Não-Funcionais

- **RNF01 (desempenho)** — Toda listagem é paginada no servidor (`tamanho` 20, máximo 100);
  nenhuma tela baixa a lista inteira para filtrar no navegador; filtros mudam a URL e geram uma
  só requisição. Páginas da plataforma carregadas sob demanda (`lazy`).
- **RNF02 (acessibilidade)** — Formulários de dinheiro, preço, cotação e motivo atendem WCAG
  2.2 AA: rótulo visível, dica com a unidade (reais, centavos não aparecem), erro ligado por
  `aria-describedby`, foco no primeiro campo com erro; `ConfirmacaoAcao` com foco preso; selos
  com texto, nunca só cor. Verificado nos testes de componente por papel e nome acessível.
- **RNF03 (segurança)** — Nenhuma credencial de provedor aparece em tela, cache do TanStack
  Query, `localStorage`, log ou mensagem de erro: o formulário usa `EntradaSenha` vazia, o
  valor sai só no corpo do `PUT` e o estado do formulário é zerado após a resposta (teste
  unitário confere que a resposta e o cache não contêm o valor digitado).
- **RNF04 (dinheiro)** — 100% das chamadas de ajuste e estorno saem com `Idempotency-Key`
  UUID, a mesma em todas as tentativas de uma mesma confirmação (teste unitário).
- **RNF05 (privacidade)** — O app não tenta desmascarar CPF, CNPJ, e-mail ou telefone: exibe o
  que a API devolve.
- **RNF06 (qualidade)** — Cobertura ≥ 80% nos arquivos de `src/funcionalidades/plataforma`.

## Design técnico

### Rotas do app

| Caminho | Título | Perfis | Página (`src/funcionalidades/plataforma/paginas/`) |
|---|---|---|---|
| `/plataforma` | Painel da plataforma | SUPER_ADMIN, SUPORTE | `pagina-painel.tsx` |
| `/plataforma/provedores` | Provedores | SUPER_ADMIN, SUPORTE | `pagina-provedores.tsx` |
| `/plataforma/precos` | Preços e cotação | SUPER_ADMIN, SUPORTE | `pagina-precos.tsx` |
| `/plataforma/organizacoes` | Organizações | SUPER_ADMIN, SUPORTE | `pagina-organizacoes.tsx` |
| `/plataforma/organizacoes/:idOrganizacao` | Organização | SUPER_ADMIN, SUPORTE | `pagina-organizacao.tsx` |
| `/plataforma/usuarios` | Usuários | SUPER_ADMIN, SUPORTE | `pagina-usuarios.tsx` |
| `/plataforma/usuarios/:idUsuario` | Usuário | SUPER_ADMIN, SUPORTE | `pagina-usuario.tsx` |
| `/plataforma/pedidos` | Pedidos | SUPER_ADMIN, SUPORTE | `pagina-pedidos.tsx` |
| `/plataforma/pedidos/:idPedido` | Pedido | SUPER_ADMIN, SUPORTE | `pagina-pedido.tsx` |
| `/plataforma/recargas` | Recargas | SUPER_ADMIN, SUPORTE | `pagina-recargas.tsx` |
| `/plataforma/landings` | Landings | SUPER_ADMIN, SUPORTE | `pagina-landings.tsx` |
| `/plataforma/landings/:idLanding` | Landing | SUPER_ADMIN, SUPORTE | `pagina-landing.tsx` |
| `/plataforma/auditoria` | Auditoria | SUPER_ADMIN, SUPORTE | `pagina-auditoria.tsx` |
| `/admin/provedores` | (redireciona) | SUPER_ADMIN, SUPORTE | redirecionamento no `rotas.tsx` |
| `/admin/recargas/:idRecarga` | (redireciona) | SUPER_ADMIN, SUPORTE | redirecionamento no `rotas.tsx` |

`/plataforma/ajustes` sai da tabela da 001: o ajuste fica no detalhe da organização, o
estorno no detalhe do pedido e o histórico na auditoria (filtro `carteira.ajuste_manual` e
`carteira.estorno_manual`). Todas as rotas `/plataforma/*` recebem a guarda
`exigirSegundoFator` (spec 002 do app). A regra `plataforma` de
`src/compartilhado/dominio/permissoes.ts` passa a listar as rotas novas.

### Telas e componentes

| Tela | Componentes de `src/compartilhado/ui` |
|---|---|
| Painel | `CabecalhoPagina`, `BarraFiltros` (período), `CartaoMetrica`, `Cartao`, `ResumoValores` (composição da receita), `TabelaDados` (provedores), `SeloStatus`, `Aviso`, `Esqueleto` |
| Provedores | `CabecalhoPagina`, `TabelaDados`, `SeloStatus`, `Interruptor`, `Entrada` (prioridade), `MenuAcoes`, `Gaveta` (credenciais), `CampoFormulario`, `EntradaSenha`, `Botao`, `ListaChaveValor`, `Aviso`, `ConfirmacaoAcao` |
| Preços e cotação | `CabecalhoPagina`, `Cartao`, `TabelaDados`, `EntradaDinheiro`, `Entrada` (cotação, data), `CampoFormulario`, `Botao`, `ConfirmacaoAcao`, `Aviso` |
| Organizações e usuários (lista) | `CabecalhoPagina`, `BarraFiltros`, `TabelaDados`, `SeloStatus`, `Paginacao`, `EstadoVazio` |
| Organização (detalhe) | `CabecalhoPagina` (ações Ajustar saldo, Bloquear ou Desbloquear), `Abas` (Dados, Extrato), `ListaChaveValor`, `CartaoMetrica` (saldo), `BarraFiltros`, `TabelaDados`, `Modal` (ajuste), `Segmentado` (Crédito ou Débito), `EntradaDinheiro`, `AreaTexto` (motivo), `ResumoValores`, `ConfirmacaoAcao`, `Aviso` |
| Usuário (detalhe) | `CabecalhoPagina`, `ListaChaveValor`, `SeloStatus`, `Modal` (motivo), `AreaTexto`, `ConfirmacaoAcao` |
| Pedidos | `BarraFiltros`, `TabelaDados`, `SeloStatus`; detalhe com `ListaChaveValor`, `LinhaDoTempo` (tentativas, quando a resposta trouxer), `Modal` (estorno), `EntradaDinheiro`, `AreaTexto`, `ResumoValores`, `ConfirmacaoAcao` |
| Recargas | `BarraFiltros`, `TabelaDados` (linha realçada pelo `destaque`), `SeloStatus`, `Aviso` |
| Landings | `BarraFiltros`, `TabelaDados`, `SeloStatus`; detalhe com `ListaChaveValor`, `Cartao`, `TabelaDados` (publicações), `Modal` (motivo), `AreaTexto`, `ConfirmacaoAcao` |
| Auditoria | `BarraFiltros`, `TabelaDados`, `Gaveta`, `ListaChaveValor`, `CaixaCodigo` (valores antes e depois), `Paginacao` |

O modal de motivo (bloquear, desbloquear, retirar) é um componente da funcionalidade
(`componentes/modal-motivo.tsx`) com `AreaTexto` limitada a 10–500 caracteres e contador.

### Estrutura

```
src/funcionalidades/plataforma/
  rotas.tsx                 rotas, guardas, redirecionamentos de /admin
  paginas/                  uma página por rota da tabela
  componentes/              tabela-provedores, gaveta-credenciais, cartao-precos-niveis,
                            cartao-precos-landing, cartao-cotacao, modal-ajuste-saldo,
                            modal-estorno, modal-motivo, extrato-organizacao
  esquemas/                 ajuste, estorno, motivo, preço, cotação, credenciais
  hooks/                    use-permissao-plataforma (lê usuario.permissoesPlataforma)
src/compartilhado/dominio/
  status-organizacao.ts     ATIVA, BLOQUEADA (e os demais do enum gerado)
  status-usuario.ts         status do enum gerado
  perfil-plataforma.ts      SUPER_ADMIN "Super Admin", SUPORTE "Suporte"
```

Mapas reusados: `status-pedido.ts`, `nivel.ts` (spec 003), `status-recarga.ts`,
`tipo-lancamento.ts` (spec 004), `status-landing.ts` (spec 007). Esta funcionalidade não
importa outra funcionalidade (fronteira do ESLint); o que é comum fica em `compartilhado`.

### Fluxos

1. **Painel:** filtros `de`/`ate` na URL (`AAAA-MM-DD`, padrão últimos 30 dias); hook gerado de
   `GET /v1/plataforma/painel` com o período convertido para início e fim do dia em
   `America/Sao_Paulo`.
2. **Provedores:** hook gerado de `GET /v1/plataforma/provedores`; interruptor e prioridade
   chamam o `PATCH` (o interruptor desativar pede `ConfirmacaoAcao`, porque tira o provedor do
   roteamento); "Credenciais" abre a `Gaveta` com o formulário só de escrita; "Atualizar saldo"
   chama a rota 202 e agenda uma nova busca em 5 s.
3. **Preços:** cada linha tem "Editar" que vira `EntradaDinheiro` com "Salvar"; salvar abre
   `ConfirmacaoAcao` com o preço atual e o novo; com sucesso, invalida a consulta do cartão.
4. **Ajuste de saldo:** "Ajustar saldo" → `Modal` com `Segmentado` (Crédito ou Débito),
   `EntradaDinheiro`, motivo e `ResumoValores` (saldo atual, ajuste, saldo após) →
   "Continuar" → `ConfirmacaoAcao` (gera a `Idempotency-Key`) → `POST .../carteira/ajustes`
   com o valor com sinal → invalida o detalhe e o extrato.
5. **Estorno:** "Estornar" no detalhe do pedido → `Modal` com valor (máximo sugerido) e motivo
   → `ConfirmacaoAcao` (gera a chave) → `POST .../estornos` → invalida o detalhe e a lista.
6. **Bloquear, desbloquear, retirar:** `modal-motivo` → `ConfirmacaoAcao` → rota `POST` →
   detalhe atualizado com a resposta.
7. **Redirecionamentos:** `/admin/provedores` e `/admin/recargas/:idRecarga` são rotas de
   redirecionamento (`replace`) com as mesmas guardas da área.

### Contratos (API / dados)

Tipos, esquemas Zod e hooks vêm do Orval (`pnpm api:gerar`), nunca escritos à mão.
Legenda: **L** = `SUPER_ADMIN` e `SUPORTE` (`plataforma:ler`); **E** = só `SUPER_ADMIN`.

**Rotas consumidas** (spec 010 da API)

| Rota | Acesso | Uso no app |
|---|---|---|
| `GET /v1/plataforma/painel?de&ate` | L | Painel (RF06–RF09) |
| `GET /v1/plataforma/provedores` | L | Lista de provedores (RF10) |
| `GET /v1/plataforma/provedores/{id}` | L | Recarregar um provedor após ação |
| `PATCH /v1/plataforma/provedores/{id}` | E (`plataforma:configurar`) | `{ ativo?, prioridade? }` (RF11) |
| `PUT /v1/plataforma/provedores/{id}/credenciais` | E (`plataforma:configurar`) | `{ credenciais: {...} }` → `{ credenciaisConfiguradas, credenciaisAtualizadasEm }` (RF12) |
| `POST /v1/plataforma/provedores/{id}/saldo/atualizar` | E (`plataforma:configurar`) | 202 `{ solicitadoEm }` (RF13) |
| `GET /v1/plataforma/precos-niveis` | L | `{ itens: [{ nivel, precoCentavos ou null, atualizadoEm, atualizadoPor }] }` (RF15) |
| `PUT /v1/plataforma/precos-niveis/{nivel}` | E (`plataforma:configurar`) | `{ precoCentavos }` (RF16) |
| `DELETE /v1/plataforma/precos-niveis/{nivel}` | E (`plataforma:configurar`) | Voltar ao preço padrão (RF16) |
| `GET /v1/plataforma/precos-landing` | L | `{ itens: [{ prazoHoras, precoCentavos, atualizadoEm, atualizadoPor }] }` (RF15) |
| `PUT /v1/plataforma/precos-landing/{prazoHoras}` | E (`plataforma:configurar`) | `{ precoCentavos }` (RF16) |
| `GET /v1/plataforma/cotacao-dolar` | L | `{ valor, referenciaEm, atualizadaEm, atualizadaPor, desatualizada }` (RF15) |
| `PUT /v1/plataforma/cotacao-dolar` | E (`plataforma:configurar`) | `{ valor: "5.4321", referenciaEm: "2026-12-03" }` (RF17) |
| `GET /v1/plataforma/organizacoes?busca&status` | L | Lista (RF19) |
| `GET /v1/plataforma/organizacoes/{id}` | L | Detalhe (RF20) |
| `POST /v1/plataforma/organizacoes/{id}/bloquear` e `/desbloquear` | E (`plataforma:moderar`) | `{ motivo }` (RF24) |
| `GET /v1/plataforma/organizacoes/{id}/carteira/lancamentos?tipo&de&ate` | L | Extrato (RF20) |
| `POST /v1/plataforma/organizacoes/{organizacaoId}/carteira/ajustes` | E (`plataforma:financeiro`) + `Idempotency-Key` | `{ valorCentavos, motivo }` → `{ lancamentoId, saldoDisponivelCentavos, saldoReservadoCentavos }` (RF21) |
| `GET /v1/plataforma/usuarios?busca&status&perfilPlataforma` | L | Lista (RF23) |
| `GET /v1/plataforma/usuarios/{id}` | L | Detalhe (RF23) |
| `POST /v1/plataforma/usuarios/{id}/bloquear` e `/desbloquear` | E (`plataforma:moderar`) | `{ motivo }` (RF24) |
| `GET /v1/plataforma/pedidos?organizacaoId&status&nivel&provedorId&de&ate` | L | Lista `PedidoPlataformaResumo` (RF26) |
| `GET /v1/plataforma/pedidos/{id}` | L | Detalhe `PedidoPlataformaDetalhe` (RF27) |
| `POST /v1/plataforma/organizacoes/{organizacaoId}/pedidos/{pedidoId}/estornos` | E (`plataforma:financeiro`) + `Idempotency-Key` | `{ valorCentavos, motivo }` → `{ lancamentoId, valorEstornadoTotalCentavos, saldoDisponivelCentavos }` (RF28) |
| `GET /v1/plataforma/recargas?organizacaoId&status&de&ate` | L | Lista (RF30) |
| `GET /v1/plataforma/landings?organizacaoId&status&slug` | L | Lista (RF31) |
| `GET /v1/plataforma/landings/{id}` | L | Detalhe (RF31) |
| `POST /v1/plataforma/landings/{id}/retirar` | E (`plataforma:moderar`) | `{ motivo }` (RF32) |
| `GET /v1/plataforma/auditoria?acao&organizacaoId&atorId&recursoTipo&recursoId&de&ate` | L | Lista (RF33) |
| `GET /v1/sessao` | sessão | `usuario.perfilPlataforma` e `usuario.permissoesPlataforma` (RF01, RF04) |

Campos de `PedidoPlataformaResumo` usados: `id`, `organizacao { id, nome }`, `nivel`,
`status`, `precoCentavos`, `valorCapturadoCentavos`, `estornadoCentavos`, `custoCentavos`,
`margemCentavos`, `provedorFinal { id, nome }` ou nulo, `tentativas`, `criadoEm`,
`finalizadoEm`. Campos do painel: os de `PainelResposta` da spec 010 da API (financeiro,
pedidos, recargas, provedores com `taxaEntregaBps` e `saldoBaixo`, cotação com
`desatualizada`).

**Credenciais:** o corpo segue o esquema por provedor que o Orval gerar a partir do
OpenAPI. Se o contrato gerado não detalhar os campos de cada provedor, o formulário usa o
corpo mínimo `{ credenciais: { credencial, segredoWebhook } }`, com `segredoWebhook`
opcional e só para provedores que recebem webhook (ADR-003).

**Erros tratados na tela:** `PLATAFORMA_ACESSO_NEGADO`, `PLATAFORMA_SOMENTE_LEITURA`,
`IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO`, `ACESSO_SEGUNDO_FATOR_OBRIGATORIO` (RF03);
`PLATAFORMA_PERIODO_INVALIDO` (RF09); `PROVEDORES_CREDENCIAL_AUSENTE`,
`PROVEDORES_CONFIGURACAO_INVALIDA` (RF14); `PLATAFORMA_PRECO_INVALIDO`,
`PLATAFORMA_COTACAO_INVALIDA` (RF18); `PLATAFORMA_AJUSTE_ACIMA_DO_LIMITE`,
`PLATAFORMA_MOTIVO_OBRIGATORIO`, `CARTEIRA_SALDO_INSUFICIENTE` (RF22);
`PLATAFORMA_USUARIO_PROTEGIDO` (RF25); `PLATAFORMA_ESTORNO_INVALIDO` (RF29);
`PLATAFORMA_ORGANIZACAO_NAO_ENCONTRADA`, `PLATAFORMA_USUARIO_NAO_ENCONTRADO`,
`PLATAFORMA_PEDIDO_NAO_ENCONTRADO`, `PLATAFORMA_PROVEDOR_NAO_ENCONTRADO`,
`PLATAFORMA_LANDING_NAO_ENCONTRADA` (RF34); `IDEMPOTENCIA_*` → `Aviso` com o `detail`;
400 de validação → `erros[]` nos campos.

**Tempo real:** nenhuma entrada nova em `RECURSOS_POR_EVENTO`. As notificações da equipe
(saldo baixo, provedor retirado, recarga em análise) chegam pelo sino da spec 003 do app e
caem nos redirecionamentos do RF05.

### Integrações externas

Nenhuma nova. O app só fala com a `wabazsms-api`; provedores, Mercado Pago e Meta ficam
atrás da API. Testes simulam a API com MSW; nenhum teste chama provedor real.

## Dependências

- Spec 001 do app (catálogo de componentes, `useFiltrosUrl`, `useChaveIdempotencia`,
  `cliente-http.ts`, tabela de rotas e menu).
- Spec 002 do app (cliente Orval gerado, `exigirSegundoFator`, sessão com
  `permissoesPlataforma`).
- Spec 003 do app (mapas `status-pedido.ts` e `nivel.ts`; notificações).
- Spec 004 do app (mapas `status-recarga.ts` e `tipo-lancamento.ts`).
- Spec 007 do app (mapa `status-landing.ts`).
- Spec 010 da API (`wabazsms-api`) publicada no `openapi.json`, com 005, 004 e 008 da API.

## Decisões técnicas (ADRs)

### ADR-001 — Escrita por permissão, Suporte só leitura (atende: RF01, RF04)
- **Contexto:** Super Admin e Suporte veem a mesma área; só o Super Admin escreve; a API
  devolve as permissões em `GET /v1/sessao`.
- **Decisão:** rota e menu por perfil (`permissoes.ts`); cada botão de escrita por permissão
  (`plataforma:configurar`, `plataforma:financeiro`, `plataforma:moderar`) lida de
  `usuario.permissoesPlataforma`. Para o Suporte, os botões não aparecem.
- **Motivo:** mesma regra do resto do app (perfil abre a tela, permissão habilita a ação).
  Descartado: telas separadas para Suporte (duplicação) e botões desabilitados com explicação
  (poluem a tela de quem nunca vai escrever).
- **Consequências:** a API continua decidindo (403 `PLATAFORMA_SOMENTE_LEITURA` tratado no
  RF03 se a sessão estiver desatualizada).

### ADR-002 — Sem `/plataforma/ajustes`; ações no contexto (atende: RF21, RF28, RF33)
- **Contexto:** a 001 reservou `/plataforma/ajustes`; a API não tem listagem de ajustes, só
  as rotas de criar ajuste (por organização) e estorno (por pedido) e a auditoria.
- **Decisão:** remover a rota; o ajuste fica no detalhe da organização, o estorno no detalhe
  do pedido e o histórico na auditoria filtrada por `carteira.ajuste_manual` e
  `carteira.estorno_manual`.
- **Motivo:** a ação acontece onde o Super Admin já está olhando, com os dados de contexto
  (saldo, valor capturado). Descartado: uma tela que pede organização ou pedido por id (mais
  passos e risco de lançar na conta errada).
- **Consequências:** o menu perde a entrada "Ajustes e estornos"; a tabela da 001 é
  atualizada.

### ADR-003 — Credenciais só de escrita, com corpo mínimo de reserva (atende: RF12, RNF03)
- **Contexto:** a rota recebe `{ credenciais: { ...campos do provedor (005) } }`, mas a spec
  010 da API não lista os campos de cada provedor; a API nunca devolve credencial.
- **Decisão:** formulário com `EntradaSenha` sempre vazio; se o esquema gerado trouxer os
  campos por provedor, o formulário os usa; senão, envia `{ credenciais: { credencial,
  segredoWebhook } }` (segredo opcional). A tela mostra só "Credenciais configuradas em".
- **Motivo:** seguir o contrato sem inventar campos e sem nunca exibir segredo. Descartado:
  campo de JSON livre (fácil de errar e de vazar em captura de tela) e mostrar parte da
  credencial (a API não devolve).
- **Consequências:** lacuna registrada; quando o contrato detalhar os campos, o formulário
  passa a segui-lo sem mudar a tela.

### ADR-004 — Cotação com até 4 casas (atende: RF17)
- **Contexto:** a spec 005 da API fala em até 6 casas; a rota da spec 010 documenta valor em
  texto com 4 casas (`"5.4321"`), entre 1 e 20.
- **Decisão:** o app aceita até 4 casas, porque é a rota que ele chama; envia texto com ponto
  decimal, digitado com vírgula.
- **Motivo:** obedecer o contrato da rota consumida. Descartado: aceitar 6 casas e arriscar
  `PLATAFORMA_COTACAO_INVALIDA`.
- **Consequências:** divergência registrada como lacuna; se a API aceitar 6, muda só o
  esquema.

### ADR-005 — Redirecionar os caminhos `/admin` das notificações (atende: RF05)
- **Contexto:** as notificações da API apontam para `/admin/provedores` e
  `/admin/recargas/:id`; o app usa `/plataforma/*` e `caminhoSeguro` aceita só caminho
  interno.
- **Decisão:** rotas de redirecionamento no app, com as mesmas guardas.
- **Motivo:** o link funciona hoje sem esperar mudança na API. Descartado: mudar o texto das
  notificações (fora deste repositório) e renomear a área para `/admin` (a 001 já fixou
  `/plataforma`).
- **Consequências:** lacuna registrada para a API passar a usar `/plataforma`.

### ADR-006 — Recarga em análise por lista filtrada e destaque (atende: RF05, RF30)
- **Contexto:** a API não tem detalhe de recarga da plataforma nem filtro por id.
- **Decisão:** `/admin/recargas/:id` leva a `/plataforma/recargas?status=EM_ANALISE&destaque=:id`;
  a lista realça a linha se ela estiver na página.
- **Motivo:** não inventar rota. Descartado: chamar a rota de detalhe do cliente
  (`GET /v1/recargas/{id}`), que é por organização ativa e recusaria a equipe.
- **Consequências:** com muitas recargas em análise, a linha pode estar em outra página; o
  `Aviso` do RF30 diz isso.

### ADR-007 — Painel sem gráfico, período padrão de 30 dias (atende: RF06)
- **Contexto:** a rota devolve totais do período; o exemplo da API usa 30 dias.
- **Decisão:** cartões de métrica e tabela de provedores; período padrão dos últimos 30 dias,
  editável na URL.
- **Motivo:** mostrar o que a API devolve, sem dependência nova de gráfico. Descartado:
  biblioteca de gráficos (sem série temporal para desenhar).
- **Consequências:** série temporal fica para uma spec futura, se a API passar a devolver.

### ADR-008 — Confirmar antes de mudar preço, cotação ou desativar provedor (atende: RF11, RF16, RF17)
- **Contexto:** preço e cotação valem para pedidos novos na hora; desativar tira o provedor
  do roteamento.
- **Decisão:** `ConfirmacaoAcao` com o valor atual e o novo antes de salvar; ativar e mudar a
  prioridade salvam direto.
- **Motivo:** um zero a mais no preço afeta todos os clientes. Descartado: confirmar toda
  mudança (atrito em ações reversíveis e sem efeito em dinheiro).
- **Consequências:** um clique a mais nas mudanças de dinheiro.

### ADR-009 — Detalhes da execução do painel (atende: RF03, RF12, RF16, RF21 a RF33, RNF01, RNF03)
- **Decisão:**
  - **Busca:** os campos de busca usam `useBuscaAdiada` (400 ms) e só gravam na URL quando a pessoa para de digitar, sem apagar os outros filtros.
  - **Tabela e 2FA:** a `TabelaDados` ganha a prop `linhaDestacada` (realce com `aria-current`). Os códigos e o caminho da 2FA obrigatória sobem para `compartilhado/dominio/dois-fatores.ts`.
  - **Dinheiro:** ajuste, estorno e preço seguem formulário, depois "Continuar", depois `ConfirmacaoAcao`. A `Idempotency-Key` nasce na confirmação. Um 5xx fica na confirmação e "Tentar de novo" usa a mesma chave; uma recusa de negócio volta ao formulário e descarta a chave.
  - **Credenciais:** a mutação usa `gcTime: 0` e é zerada depois da resposta.
  - **Reuso:** `statusOrganizacao` (`organizacao.ts`) e `rotuloPerfil` (`perfis.ts`) no lugar de `status-organizacao.ts` e `perfil-plataforma.ts`, e uma `tabela-precos` única para níveis e prazos de landing.
  - **Filtros e ações:** filtros de id são texto livre, validados pela API. "Retirar do ar" fica escondido só para landing `RETIRADA` ou `APAGADA`.
  - **Mapa `status-landing.ts`:** foi criado aqui, exatamente como a spec 007 define, porque a 007 ainda não foi executada.
- **Motivo:**
  - a busca faz uma requisição por termo (RNF01) e o valor digitado das credenciais não fica no cache (RNF03);
  - a fronteira do ESLint impede a plataforma de importar de `app/`;
  - o reuso evita mapas duplicados, e a 008 depende do mapa de landings.

### ADR-010 — Ajustes ao contrato real da API (atende: RF07, RF10 a RF17, RF26, RF30, RF31)
- **Decisão:**
  - **Provedores:**
    - sem selo "Saldo baixo": a tabela mostra `saldoCentavos` e `saldoAtualizadoEm`;
    - o provedor é endereçado pelo `identificador`;
    - a lista usa `credenciaisConfiguradas`, e "Credenciais configuradas em" só aparece com a resposta do `PUT`;
    - a taxa de entrega é `{ percentual, amostra, origem }`.
  - **Pedidos e extrato:** sem filtro `provedorId`, e `status` e `tipo` aceitam um valor só.
  - **Preços e cotação:**
    - a faixa de preço vai de 100 a 100 000 centavos;
    - os preços mostram `atualizadoPor` como id;
    - a cotação não diz quem alterou nem quando.
  - **Validação e listas:**
    - o motivo é limitado a 10–500 caracteres, como a regra da API;
    - o período do painel vai como instantes ISO em `[de, ate)`, do início do dia `de` ao início do dia seguinte a `ate`, em São Paulo;
    - recargas e landings mostram o id da organização, sem o nome;
    - perfil e status de membros mostram o rótulo conhecido ou o próprio código.
- **Motivo:** o contrato publicado vale sobre o texto da spec. As ADR-011 a ADR-014 da spec 010 da API decidiram esses pontos.

## Riscos e trade-offs

- Sessão com permissão desatualizada (perfil mudou) → a API responde 403 e o app mostra o
  `detail` (RF03); a sessão é recarregada ao trocar de rota pela casca da 001.
- Super Admin digita débito como crédito → `Segmentado` explícito, `ResumoValores` com o saldo
  após e `ConfirmacaoAcao` com o sinal por extenso ("Debitar R$ 50,00").
- Credencial digitada fica na memória do formulário → o estado é zerado após a resposta e ao
  fechar a `Gaveta` (RNF03).
- Duplo clique em ajuste ou estorno → `Idempotency-Key` por confirmação (RNF04).

### Lacunas do contrato da API

1. Campos de credencial por provedor não listados na spec 010 (ADR-003).
2. Sem rota para a configuração não secreta do provedor nem para gerar o token do webhook da
   OnlineSim (RF25 e RF28 da spec 005 da API ficam sem tela).
3. Sem detalhe de recarga da plataforma nem filtro por id (ADR-006).
4. Notificações apontam para `/admin/...` em vez de `/plataforma/...` (ADR-005).
5. Cotação: 4 casas na rota da 010, 6 casas na 005 (ADR-004).
6. Dois códigos para 2FA obrigatória: `ACESSO_SEGUNDO_FATOR_OBRIGATORIO` (003 da API) e
   `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO` (010 da API); o app trata os dois igual (RF03).

## Critérios de aceitação

- [x] (RF01) Um usuário com perfil `SUPORTE` DEVE ver o menu "Plataforma" com as nove
  entradas; um `ADMIN` de organização NÃO DEVE ver o menu e, ao abrir `/plataforma`, DEVE ir
  para o início. (Vitest)
- [x] (RF02) Um `SUPER_ADMIN` sem 2FA que abre `/plataforma/pedidos` DEVE ser levado a
  `/conta/seguranca?obrigatoria=1` com `voltar` igual a `/plataforma/pedidos`. (Vitest)
- [x] (RF03) Um 403 `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO` DEVE exibir o botão "Ativar
  verificação em duas etapas"; um 403 `PLATAFORMA_SOMENTE_LEITURA` DEVE exibir o `detail` e o
  rastreio. (Vitest + MSW)
- [x] (RF04) Com `permissoesPlataforma` só `plataforma:ler`, NÃO DEVEM existir os botões
  "Ajustar saldo", "Bloquear", "Estornar", "Retirar do ar", "Credenciais" e "Atualizar
  saldo"; com as quatro permissões, DEVEM existir. (Vitest)
- [x] (RF05) Abrir `/admin/provedores` DEVE levar a `/plataforma/provedores`; abrir
  `/admin/recargas/abc` DEVE levar a `/plataforma/recargas?status=EM_ANALISE&destaque=abc`.
  (Vitest)
- [x] (RF06, RF35) O painel DEVE chamar `GET /v1/plataforma/painel` com o período padrão de 30
  dias e exibir `margemBps: 5088` como "50,88%" e `receitaLiquidaCentavos: 1288100` como
  "R$ 12.881,00". (Vitest + MSW)
- [x] (RF07) Ajustado ao contrato (ADR-010): a API não publica `saldoBaixo` (ADR-011 da spec 010 da API); a tabela de provedores DEVE exibir o saldo e a hora da leitura (`saldoCentavos`, `saldoAtualizadoEm`). (Vitest)
- [x] (RF08) Com `cotacaoDolar.desatualizada: true`, o painel DEVE exibir "A cotação do dólar
  está desatualizada." com link para `/plataforma/precos`. (Vitest)
- [x] (RF09) Um 400 `PLATAFORMA_PERIODO_INVALIDO` DEVE exibir o `detail` junto do filtro.
  (Vitest)
- [x] (RF10) A lista de provedores DEVE mostrar "Credencial configurada: Não" para
  `credencialConfigurada: false` e o motivo da retirada quando houver. (Vitest)
- [x] (RF11) Mudar a prioridade para 5 DEVE enviar `PATCH` com corpo `{ prioridade: 5 }` e nada
  mais; desativar DEVE pedir confirmação antes do `PATCH`. (Vitest + MSW)
- [x] (RF12, RNF03) Enviar credenciais DEVE chamar `PUT .../credenciais` e, após 200, os campos
  DEVEM ficar vazios, a tela DEVE mostrar "Credenciais configuradas em" e o valor digitado NÃO
  DEVE aparecer no DOM nem no cache do `QueryClient`. (Vitest)
- [x] (RF13) "Atualizar saldo" DEVE chamar `POST .../saldo/atualizar`, mostrar o toast e buscar
  a lista de novo após 5 s. (Vitest com relógio falso)
- [x] (RF14) Um 422 `PROVEDORES_CREDENCIAL_AUSENTE` ao ativar DEVE voltar o interruptor para
  desligado e exibir o `detail`. (Vitest)
- [x] (RF15) Um nível com `precoCentavos: null` DEVE exibir "Preço padrão". (Vitest)
- [x] (RF16) Salvar R$ 2,50 no nível `GOLD` DEVE, após a confirmação, enviar
  `PUT /v1/plataforma/precos-niveis/GOLD` com `{ precoCentavos: 250 }`; "Voltar ao preço
  padrão" DEVE enviar `DELETE`. (Vitest + MSW)
- [x] (RF17) Digitar "5,43215" DEVE mostrar erro de no máximo 4 casas; "5,4321" com data
  2026-12-03 DEVE enviar `{ valor: "5.4321", referenciaEm: "2026-12-03" }`. (Vitest)
- [x] (RF18) Um 400 `PLATAFORMA_PRECO_INVALIDO` DEVE exibir o `detail` no campo de preço.
  (Vitest)
- [x] (RF19, RNF01) A busca de organizações DEVE ir para a URL (`?busca=`) e gerar uma só
  requisição com `pagina` e `tamanho`. (Vitest)
- [x] (RF20) O detalhe da organização DEVE exibir o extrato com rótulos de
  `tipo-lancamento.ts` e o link "Pedidos da organização" para
  `/plataforma/pedidos?organizacaoId=` com o id. (Vitest)
- [x] (RF21, RNF04) Um débito de R$ 50,00 com motivo válido DEVE enviar
  `{ valorCentavos: -5000, motivo }` com `Idempotency-Key` UUID, a mesma numa nova tentativa
  após 500. (Vitest + MSW)
- [x] (RF22) Um 422 `PLATAFORMA_AJUSTE_ACIMA_DO_LIMITE` DEVE exibir o `detail` com o modal ainda
  aberto. (Vitest)
- [x] (RF23) O filtro "Perfil de plataforma: Suporte" DEVE enviar `perfilPlataforma=SUPORTE`.
  (Vitest)
- [x] (RF24) Um motivo com 9 caracteres DEVE impedir o envio com mensagem no campo; com 10,
  DEVE chamar `POST .../bloquear` com `{ motivo }`. (Vitest)
- [x] (RF25) Um 422 `PLATAFORMA_USUARIO_PROTEGIDO` DEVE exibir o `detail`. (Vitest)
- [x] (RF26) Os filtros de pedidos DEVEM refletir na URL e na query
  (`organizacaoId`, `status`, `nivel`, `de`, `ate`); `provedorId` fica de fora porque a API não
  tem esse filtro (ADR-012 da spec 010 da API; ADR-010 desta spec). (Vitest)
- [x] (RF27) O detalhe do pedido NÃO DEVE ter campo de código ou texto de SMS. (Vitest)
- [x] (RF28) Um pedido com capturado 1500 e estornado 500 DEVE sugerir R$ 10,00 no estorno e
  enviar `POST .../organizacoes/:organizacaoId/pedidos/:pedidoId/estornos` com
  `Idempotency-Key`; um pedido com capturado igual ao estornado NÃO DEVE ter "Estornar".
  (Vitest + MSW)
- [x] (RF29) Um 422 `PLATAFORMA_ESTORNO_INVALIDO` DEVE exibir o `detail` no campo de valor.
  (Vitest)
- [x] (RF30) Com `?destaque=abc` e a recarga `abc` na página, a linha DEVE ter o realce e
  `aria-current="true"`; sem ela na página, DEVE aparecer o `Aviso` com o id. (Vitest)
- [x] (RF31, RF32) Retirar do ar uma landing com motivo DEVE chamar
  `POST /v1/plataforma/landings/:id/retirar` e o selo DEVE passar a "Retirada". (Vitest)
- [x] (RF33) Filtrar a auditoria por `acao=carteira.ajuste_manual` DEVE enviar o filtro e abrir
  a `Gaveta` ao clicar num registro. (Vitest)
- [x] (RF34) Um 404 `PLATAFORMA_PEDIDO_NAO_ENCONTRADO` DEVE exibir "Não encontrado" com link
  para `/plataforma/pedidos`. (Vitest)
- [x] (RNF02) Os formulários de ajuste, estorno, preço e cotação DEVEM ter rótulo e erro
  ligados (`aria-describedby`, `aria-invalid`), verificados por consulta de papel e nome.
  (Vitest)
- [x] (RNF06) `pnpm check` DEVE passar com cobertura ≥ 80%.

## Plano de implementação

1. Rodar `pnpm api:gerar` e conferir tipos e esquemas de `/v1/plataforma/*` no gerado.
2. Mapas `status-organizacao.ts`, `status-usuario.ts`, `perfil-plataforma.ts` com testes.
3. Rotas, guardas, menu e redirecionamentos de `/admin`; remover `/plataforma/ajustes` da
   tabela e de `permissoes.ts`; hook `use-permissao-plataforma`.
4. Painel (período, métricas, provedores, aviso de cotação), com testes.
5. Provedores (lista, `PATCH`, credenciais só de escrita, atualizar saldo), com testes.
6. Preços e cotação (três cartões, confirmação), com testes.
7. Organizações (lista, detalhe, extrato, bloquear, ajuste com idempotência), com testes.
8. Usuários (lista, detalhe, bloquear), com testes.
9. Pedidos (lista, detalhe, estorno com idempotência), com testes.
10. Recargas (lista, destaque), landings (lista, detalhe, retirar), com testes.
11. Auditoria (filtros, `Gaveta`), com testes.
12. `pnpm check` e conferência visual contra o protótipo.

## Skills relacionadas

- `.agents/skills/arquitetura/` — pasta `funcionalidades/plataforma`, rotas, guardas e
  fronteiras.
- `.agents/skills/seguranca/` — permissões na tela, 2FA, credenciais nunca exibidas.
- `.agents/skills/componentes-design/` — tabelas, filtros, modais, `ConfirmacaoAcao`, WCAG.
- `.agents/skills/formularios-erros/` — esquemas de dinheiro e motivo, Problem Details.
- `.agents/skills/consumo-api/` — hooks gerados, invalidação, `Idempotency-Key`.
- `.agents/skills/convencoes/` — centavos, pontos-base, datas em `America/Sao_Paulo`.
- `.agents/skills/tecnologias/react/`, `tanstack-query/`, `react-router/`, `orval/`,
  `vitest/` — implementação e testes.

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
