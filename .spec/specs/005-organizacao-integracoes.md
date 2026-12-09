# Spec 005 — Organização, equipe, chaves de API e webhooks

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes
> do código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), das skills de `.agents/skills/` e das specs 003 e 009 da API
> (`../wabazsms-api/.spec/specs/`). Escrita sem rodada de perguntas, a pedido do Gabriel
> (02/12/2026, 23h58: "não é para me perguntar nada"): as decisões que faltavam foram
> tomadas pela recomendação técnica mais simples e estão registradas como ADRs.

| Campo | Valor |
|-------|-------|
| ID | 005 |
| Slug | `organizacao-integracoes` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-08 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Dar ao Admin da organização as telas para manter a organização em ordem: trocar a
organização ativa sabendo quando uma delas está bloqueada, editar os dados cadastrais,
convidar pessoas e gerenciar a equipe com perfis (RF-ORG-02 a RF-ORG-06, HU05 do PRD), e
preparar a integração programática com chaves de API e webhooks de saída (RF-API-02 a
RF-API-05, HU08 do PRD), sem nunca expor um segredo depois da primeira exibição.

## Contexto

A spec 001 do app entregou a casca (menu, cabeçalho, seletor de organização, rotas
`/organizacao/equipe`, `/organizacao/api` e `/organizacao/configuracoes` com
`PaginaEmConstrucao`, catálogo de componentes, `cliente-http.ts`, SSE). A spec 002 do app
gera o cliente do Orval, apaga o contrato provisório, ajusta o seletor de organização ao
retorno real (`200 SessaoAtual`) e cria a guarda `exigirSegundoFator` com a tela de
orientação em `/conta/seguranca`. Esta spec preenche as três áreas da organização.

Na API, as regras estão na spec 003 (organização, membros, convites, permissões, regra do
último Admin, evento `organizacao.atualizada`) e na spec 009 (chaves de API, webhooks de
saída, entregas). Todas as permissões usadas aqui (`organizacao:editar`,
`equipe:gerenciar`, `integracoes:gerenciar`) exigem 2FA ativa (ADR-002 da spec 003 da
API): por isso todas as rotas `/organizacao/*` ficam atrás da guarda `exigirSegundoFator`.

O protótipo (`../wabazsms-docs/prototipo/`) tem as telas "Equipe" (tabela de membros com
perfil, entrada, último acesso e status; modal "Convidar usuário"; ações reenviar
convite, desativar, reativar e remover) e "Configurações" (abas "Dados da organização",
"Dados do perfil", "Preferências", "Segurança", "Notificações", com a barra "Você tem
alterações não salvas."). Não há tela de chaves de API e webhooks no protótipo: ela segue
os mesmos padrões (`Abas`, `TabelaDados`, `Modal`, `Gaveta`).

## Escopo

**Dentro do escopo**

- Troca de organização: tratamento de `ORGANIZACAO_NAO_ENCONTRADA`, selo "Bloqueada" no
  seletor, aviso de organização ativa bloqueada no layout, 403 `ORGANIZACAO_BLOQUEADA` sem
  derrubar a sessão, evento SSE `organizacao.atualizada`.
- `/organizacao/configuracoes`: consultar e editar nome, documento, e-mail de contato e
  telefone da organização (RF-ORG-06).
- `/organizacao/equipe`: membros (listar com filtros, alterar perfil, desativar,
  reativar, remover, regra do último Admin) e convites (listar, convidar, reenviar,
  cancelar) (RF-ORG-03 a RF-ORG-05).
- `/organizacao/api`: chaves de API (listar, criar com escopos e IPs, mostrar a chave uma
  única vez, revogar) e webhooks de saída (listar, cadastrar, editar, ativar e desativar,
  rotacionar segredo, testar, remover, ver entregas e tentativas, reenviar entrega)
  (RF-API-02 a RF-API-05).
- `/organizacao/api/webhooks/:idWebhook`: detalhe do webhook com as entregas.
- Mapas de rótulos de perfil, status de membro, situação de convite, escopo de chave,
  evento de webhook e status de entrega.

**Fora do escopo**

- Aceitar convite e cadastro com convite (spec 002 do app).
- Ativação da 2FA e a tela de orientação (spec 002 do app); aqui só se usa a guarda.
- Campos do protótipo sem contrato na API: site, e-mail financeiro, "Dados do perfil"
  (foto, cargo, telefone do usuário), "Preferências" (idioma, fuso, moeda, densidade),
  "Notificações" por e-mail e push, nome e mensagem no convite.
- Membro sair da organização por conta própria, transferir a propriedade, criar ou excluir
  organização (fora do PRD; a API não oferece).
- Notas fiscais (fora do escopo do PRD).
- Atualização ao vivo das entregas de webhook (a API não publica evento SSE de entrega;
  ver ADR-006).
- Editar uma chave de API (nome, escopos ou IPs) depois de criada: a API só cria e revoga.
- Bloqueio de organização pela Cronn (spec 008 do app).

## Histórias de usuário

- **HU01** — Como membro de mais de uma organização, quero ver quais estão bloqueadas e ser
  avisado quando a ativa estiver bloqueada, para não ficar tentando operar sem entender o
  motivo.
- **HU02** — Como Admin, quero editar nome, documento, e-mail de contato e telefone da
  organização, para manter os dados corretos.
- **HU03** — Como Admin, quero convidar pessoas por e-mail com um perfil, reenviar e
  cancelar convites, para montar a equipe sem compartilhar a minha senha.
- **HU04** — Como Admin, quero alterar o perfil, desativar, reativar e remover membros, para
  manter o acesso só de quem precisa, sem nunca deixar a organização sem Admin.
- **HU05** — Como Admin, quero criar chaves de API com escopos e IPs e revogá-las, para
  integrar o meu sistema (por exemplo, o WABAZ) com segurança.
- **HU06** — Como Admin, quero cadastrar webhooks, testar e acompanhar as entregas, para
  receber os eventos de pedido e de carteira no meu sistema e corrigir falhas de entrega.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Admin (com 2FA ativa) | Usa as três telas de `/organizacao/*`. |
| Admin sem 2FA | É levado pela guarda à tela de orientação da spec 002. |
| Operador, Financeiro | Não veem as rotas (menu e guarda por perfil); só usam o seletor de organização. |
| Qualquer membro | Troca a organização ativa e vê o aviso de organização bloqueada. |
| API `wabazsms-api` | Specs 003 (organização, membros, convites, SSE) e 009 (chaves e webhooks). |

## Requisitos Funcionais (EARS)

Organização ativa e bloqueio

- **RF01** (HU01) — O seletor de organização DEVE exibir o selo "Bloqueada" ao lado de cada
  organização com `status: BLOQUEADA` em `SessaoAtual.organizacoes`. _(ubíquo)_
- **RF02** (HU01) — SE a troca de organização responder 404 `ORGANIZACAO_NAO_ENCONTRADA`,
  ENTÃO o app DEVE exibir um toast com o `detail` da API e recarregar a sessão
  (`GET /v1/sessao`), sem limpar o cache nem navegar. _(indesejado)_
- **RF03** (HU01) — ENQUANTO a organização ativa estiver com `status: BLOQUEADA`, o layout
  principal DEVE exibir no topo da área de página o `Aviso` de tom erro "Esta organização
  está bloqueada. Fale com o suporte.". _(estado)_
- **RF04** (HU01) — SE uma chamada responder 403 `ORGANIZACAO_BLOQUEADA`, ENTÃO o app DEVE
  manter a sessão, recarregar a sessão e exibir o `detail` da API (toast pelo tratamento
  global ou `Aviso` da tela), sem navegar para a entrada. _(indesejado)_
- **RF05** (HU01, HU04) — QUANDO chegar o evento SSE `organizacao.atualizada`, o app DEVE
  invalidar no cache os recursos `/v1/sessao`, `/v1/organizacao` e `/v1/membros`.
  _(evento)_

Dados da organização

- **RF06** (HU02) — QUANDO o Admin abrir `/organizacao/configuracoes`, o app DEVE exibir o
  formulário com nome, documento (CPF ou CNPJ, com máscara), e-mail de contato e telefone
  lidos de `GET /v1/organizacao`, e o status da organização. _(evento)_
- **RF07** (HU02) — ENQUANTO houver campo alterado e não salvo, o app DEVE exibir a
  `BarraSalvar` com "Você tem alterações não salvas.", "Descartar" (volta aos valores da
  API) e "Salvar". _(estado)_
- **RF08** (HU02) — QUANDO o Admin salvar, o app DEVE enviar em `PATCH /v1/organizacao` só
  os campos alterados; telefone apagado DEVE ir como `null`; ao concluir, DEVE exibir o
  toast "Dados da organização salvos." e atualizar o formulário com a resposta. _(evento)_
- **RF09** (HU02) — SE o documento não passar em `documentoValido`, o e-mail não for válido
  ou o telefone não tiver de 10 a 11 dígitos depois do `+55`, ENTÃO o app DEVE mostrar o
  erro no campo antes de enviar; SE a API responder 400 com `erros`, ENTÃO o app DEVE
  aplicar cada erro ao campo correspondente. _(indesejado)_

Membros

- **RF10** (HU04) — O app DEVE listar os membros de `GET /v1/membros` em `TabelaDados`, com
  nome (acrescido de " (você)" quando `voce` for verdadeiro), e-mail, perfil, data de
  entrada, último acesso e status, paginados e filtráveis por status e perfil pela URL.
  _(ubíquo)_
- **RF11** (HU04) — QUANDO o Admin escolher "Alterar perfil" e confirmar um novo perfil, o
  app DEVE chamar `PATCH /v1/membros/{id}` com `{ perfil }`, exibir o toast "Perfil de
  acesso atualizado." e invalidar a lista de membros; SE o membro alterado for o próprio
  usuário (`voce`), ENTÃO o app DEVE também invalidar `/v1/sessao`. _(evento)_
- **RF12** (HU04) — QUANDO o Admin confirmar "Desativar acesso" ou "Reativar acesso", o app
  DEVE chamar `POST /v1/membros/{id}/desativar` ou `POST /v1/membros/{id}/reativar` e
  atualizar a linha; a confirmação de desativar DEVE informar "As sessões abertas dessa
  pessoa serão encerradas na hora.". _(evento)_
- **RF13** (HU04) — QUANDO o Admin confirmar "Remover da organização", o app DEVE chamar
  `DELETE /v1/membros/{id}`, exibir o toast "Usuário removido da organização." e retirar a
  linha da lista. _(evento)_
- **RF14** (HU04) — SE alterar perfil, desativar ou remover responder 422
  `ORGANIZACAO_SEM_ADMIN_ATIVO`, ENTÃO o app DEVE manter o diálogo aberto e exibir o
  `detail` da API num `Aviso` de tom erro, sem alterar a lista. _(indesejado)_
- **RF15** (HU04) — O `MenuAcoes` de cada membro DEVE mostrar "Desativar acesso" só para
  membro `ATIVO` e "Reativar acesso" só para membro `DESATIVADO`. _(ubíquo)_

Convites

- **RF16** (HU03) — O app DEVE listar os convites de `GET /v1/convites` com e-mail, perfil,
  situação, quem convidou, validade e último envio, filtráveis por situação pela URL.
  _(ubíquo)_
- **RF17** (HU03) — QUANDO o Admin enviar o formulário "Convidar usuário" com e-mail e
  perfil válidos, o app DEVE chamar `POST /v1/convites`, fechar o diálogo, exibir o toast
  "Convite enviado." e invalidar a lista de convites. _(evento)_
- **RF18** (HU03) — SE o convite responder 409 `ORGANIZACAO_CONVITE_JA_MEMBRO` ou
  `ORGANIZACAO_CONVITE_PENDENTE_EXISTENTE`, ou 422 `ORGANIZACAO_LIMITE_CONVITES`, ENTÃO o
  app DEVE exibir o `detail` da API no diálogo, no campo e-mail para os dois primeiros e
  num `Aviso` para o terceiro. _(indesejado)_
- **RF19** (HU03) — QUANDO o Admin escolher "Reenviar convite" num convite `PENDENTE` ou
  `EXPIRADO`, o app DEVE chamar `POST /v1/convites/{id}/reenviar` e exibir o toast "Convite
  reenviado."; SE responder 429 `ORGANIZACAO_CONVITE_REENVIO_MUITO_CEDO`, ENTÃO DEVE exibir
  o `detail` da API como toast de erro. _(evento/indesejado)_
- **RF20** (HU03) — QUANDO o Admin confirmar "Cancelar convite" num convite `PENDENTE`, o
  app DEVE chamar `POST /v1/convites/{id}/cancelar` e atualizar a linha; SE responder 409
  `ORGANIZACAO_CONVITE_NAO_PENDENTE`, ENTÃO DEVE exibir o `detail` e recarregar a lista.
  _(evento/indesejado)_

Chaves de API

- **RF21** (HU05) — O app DEVE listar as chaves de `GET /v1/integracoes/chaves-api` com nome,
  prefixo, escopos, IPs permitidos, situação, quem criou, criação, último uso e IP do
  último uso, sem nunca exibir segredo. _(ubíquo)_
- **RF22** (HU05) — QUANDO o Admin enviar "Nova chave de API" com nome (2 a 80
  caracteres), ao menos um escopo e IPs opcionais (um por linha, até 20), o app DEVE chamar
  `POST /v1/integracoes/chaves-api` e, com a resposta, abrir um `Modal` que mostra a chave
  completa com `BotaoCopiar`, o `aviso` devolvido pela API e o botão "Já copiei". _(evento)_
- **RF23** (HU05) — QUANDO o `Modal` da chave criada for fechado, o app DEVE descartar a
  chave (zerar o estado da mutação) sem gravá-la no cache, em armazenamento do navegador
  ou na URL, e invalidar a lista de chaves. _(evento)_
- **RF24** (HU05) — QUANDO o Admin confirmar "Revogar" numa chave `ATIVA`, o app DEVE chamar
  `POST /v1/integracoes/chaves-api/{id}/revogar` e atualizar a linha com a situação
  "Revogada"; a confirmação DEVE informar "Integrações que usam esta chave param de
  funcionar na hora.". _(evento)_
- **RF25** (HU05) — SE a criação responder 400 `API_IPS_INVALIDOS` ou 422
  `API_LIMITE_CHAVES`, ENTÃO o app DEVE exibir o `detail` no campo IPs ou num `Aviso` do
  diálogo, respectivamente. _(indesejado)_
- **RF26** (HU05) — O app DEVE oferecer o link "Documentação da API", que abre
  `VITE_API_URL` + `/v1/docs` em nova aba com `rel="noopener noreferrer"`. _(ubíquo)_

Webhooks de saída

- **RF27** (HU06) — O app DEVE listar os webhooks de `GET /v1/integracoes/webhooks` com URL,
  descrição, eventos, situação (ativo ou inativo) e falhas seguidas; cada linha leva ao
  detalhe `/organizacao/api/webhooks/:idWebhook`. _(ubíquo)_
- **RF28** (HU06) — QUANDO o Admin enviar "Novo webhook" com URL, descrição opcional (até
  120 caracteres) e ao menos um evento, o app DEVE chamar `POST /v1/integracoes/webhooks` e
  mostrar o `segredo` devolvido uma única vez num `Modal` com `BotaoCopiar` e "Já copiei",
  com o mesmo descarte do RF23. _(evento)_
- **RF29** (HU06) — SE o cadastro ou a edição responder 400 `WEBHOOK_URL_NAO_PERMITIDA` ou
  422 `WEBHOOK_LIMITE`, ENTÃO o app DEVE exibir o `detail` no campo URL ou num `Aviso` do
  diálogo, respectivamente. _(indesejado)_
- **RF30** (HU06) — QUANDO o Admin abrir o detalhe, o app DEVE exibir os dados de
  `GET /v1/integracoes/webhooks/{id}` e, SE `ativo` for falso com `desativadoMotivo`, ENTÃO
  DEVE exibir `Aviso` de tom alerta com o motivo e a data; SE `falhasSeguidas` for maior
  que zero, ENTÃO DEVE exibir "N entregas seguidas falharam.". _(evento/indesejado)_
- **RF31** (HU06) — QUANDO o Admin alternar o `Interruptor` "Ativo", o app DEVE chamar
  `PATCH /v1/integracoes/webhooks/{id}` com `{ ativo }` e atualizar o detalhe e a lista.
  _(evento)_
- **RF32** (HU06) — QUANDO o Admin salvar "Editar webhook" (URL, descrição, eventos), o app
  DEVE chamar `PATCH /v1/integracoes/webhooks/{id}` só com os campos alterados. _(evento)_
- **RF33** (HU06) — QUANDO o Admin confirmar "Rotacionar segredo", o app DEVE chamar
  `POST /v1/integracoes/webhooks/{id}/segredo/rotacionar` e mostrar o novo segredo uma
  única vez, com o mesmo descarte do RF23; a confirmação DEVE informar "O segredo atual
  deixa de valer: atualize o seu sistema com o novo.". _(evento)_
- **RF34** (HU06) — QUANDO o Admin escolher "Enviar teste", o app DEVE chamar
  `POST /v1/integracoes/webhooks/{id}/testar`, exibir o toast "Evento de teste enviado. Veja
  o resultado nas entregas." e invalidar a lista de entregas; SE responder 422
  `WEBHOOK_INATIVO`, ENTÃO DEVE exibir o `detail`. _(evento/indesejado)_
- **RF35** (HU06) — QUANDO o Admin confirmar "Remover webhook", o app DEVE chamar
  `DELETE /v1/integracoes/webhooks/{id}`, exibir o toast "Webhook removido." e voltar para
  `/organizacao/api?aba=webhooks`. _(evento)_
- **RF36** (HU06) — O detalhe DEVE listar as entregas de
  `GET /v1/integracoes/webhooks/{id}/entregas` em `TabelaDados` (evento, status, tentativas,
  último status HTTP, criação, entregue em), paginadas e filtráveis por status (`PENDENTE`,
  `ENTREGUE`, `FALHOU`) e tipo de evento pela URL, com o botão "Atualizar". _(ubíquo)_
- **RF37** (HU06) — QUANDO o Admin clicar numa entrega, o app DEVE abrir a `Gaveta` com
  `GET /v1/integracoes/webhooks/{id}/entregas/{entregaId}`: tentativas (número, status HTTP,
  duração, erro resumido, horário) e o corpo enviado exibido como texto pré-formatado, sem
  interpretar HTML. _(evento)_
- **RF38** (HU06) — QUANDO o Admin escolher "Reenviar" numa entrega, o app DEVE chamar
  `POST /v1/integracoes/webhooks/{id}/entregas/{entregaId}/reenviar`, exibir o toast
  "Entrega reenviada." e invalidar a entrega e a lista. _(evento)_
- **RF39** (HU06) — O detalhe DEVE exibir a instrução de verificação: "Confira o cabeçalho
  X-WabazSMS-Assinatura: v1= seguido do HMAC-SHA256, com o segredo, de timestamp.corpo
  (timestamp do cabeçalho X-WabazSMS-Timestamp e o corpo exato recebido). Recuse carimbos
  com mais de 5 minutos e eventos com X-WabazSMS-Evento-Id já processado.". _(ubíquo)_

Acesso

- **RF40** (HU02 a HU06) — ENQUANTO `organizacaoAtiva.exigeSegundoFator` for `true`, toda
  rota `/organizacao/*` DEVE levar a `/conta/seguranca?obrigatoria=1&voltar=` seguido do
  caminho pedido (guarda `exigirSegundoFator` da spec 002). _(estado)_

## Requisitos Não-Funcionais

- **RNF01 (segurança)** — Chave de API e segredo de webhook existem só no estado da mutação
  enquanto o `Modal` está aberto: 0 ocorrências do valor em `localStorage`,
  `sessionStorage`, cache do TanStack Query, URL ou console (conferido em teste unitário
  que inspeciona o cache depois de fechar o `Modal`).
- **RNF02 (segurança)** — 0 uso de `dangerouslySetInnerHTML`; o corpo da entrega é
  renderizado como texto (conferido por teste com corpo contendo `script`).
- **RNF03 (acessibilidade)** — Telas desta spec com WCAG 2.2 AA nos itens da skill
  `componentes-design`: todo diálogo com foco preso e título ligado, `MenuAcoes` operável
  por teclado, `Interruptor` com rótulo, selo de status com texto (nunca só cor), alvo
  clicável ≥ 24 × 24 px.
- **RNF04 (desempenho)** — Cada página desta spec é carregada sob demanda (`lazy`) e mostra
  `Esqueleto` enquanto a primeira consulta não termina; nenhuma consulta periódica
  (`refetchInterval` = 0 em todas as consultas desta spec).
- **RNF05 (qualidade)** — Cobertura ≥ 80% (linhas, funções, ramos e instruções) nos arquivos
  de `src/funcionalidades/organizacao/` e nos mapas novos de `src/compartilhado/dominio/`.

## Design técnico

### Rotas do app

| Caminho | Título | Perfis | Guardas | Componentes de `src/compartilhado/ui` |
|---|---|---|---|---|
| `/organizacao/configuracoes` | Configurações | ADMIN | sessão, cadastro completo, perfil, `exigirSegundoFator` | `CabecalhoPagina`, `Cartao`, `CampoFormulario`, `Entrada`, `EntradaDocumento`, `SeloStatus`, `BarraSalvar`, `Aviso`, `Esqueleto` |
| `/organizacao/equipe` | Equipe | ADMIN | idem | `CabecalhoPagina`, `Abas`, `BarraFiltros`, `SeletorDropdown`, `TabelaDados`, `Paginacao`, `SeloStatus`, `MenuAcoes`, `Modal`, `Escolha`, `CampoFormulario`, `Entrada`, `ConfirmacaoAcao`, `Aviso`, `EstadoVazio`, `Botao`, `exibirToast` |
| `/organizacao/api` | API e webhooks | ADMIN | idem | `CabecalhoPagina`, `Abas`, `TabelaDados`, `SeloStatus`, `MenuAcoes`, `Modal`, `CampoFormulario`, `Entrada`, `AreaTexto`, `Caixa`, `BotaoCopiar`, `ConfirmacaoAcao`, `Aviso`, `EstadoVazio`, `Botao`, `exibirToast` |
| `/organizacao/api/webhooks/:idWebhook` | Webhook | ADMIN | idem | `CabecalhoPagina`, `Cartao`, `ListaChaveValor`, `Interruptor`, `Aviso`, `BarraFiltros`, `SeletorDropdown`, `TabelaDados`, `Paginacao`, `SeloStatus`, `Gaveta`, `Modal`, `Caixa`, `BotaoCopiar`, `ConfirmacaoAcao`, `Botao`, `EstadoVazio` |

A aba ativa de `/organizacao/equipe` (`membros` ou `convites`) e de `/organizacao/api`
(`chaves` ou `webhooks`) fica na URL (`?aba=`), pelo `useFiltrosUrl`, para o link ser
compartilhável e o voltar do navegador funcionar.

### Estrutura de pastas

```
src/funcionalidades/organizacao/
  rotas.tsx
  paginas/       pagina-configuracoes.tsx, pagina-equipe.tsx, pagina-api.tsx, pagina-webhook.tsx
  componentes/   formulario-organizacao, aba-membros, aba-convites, dialogo-convidar,
                 dialogo-alterar-perfil, aba-chaves-api, dialogo-nova-chave, dialogo-segredo-unico,
                 aba-webhooks, dialogo-webhook (novo e editar), gaveta-entrega, instrucao-assinatura
  hooks/         composições dos hooks gerados (ex.: mutações com invalidação)
  esquemas/      esquema-organizacao, esquema-convite, esquema-chave-api, esquema-webhook
src/compartilhado/dominio/
  perfis.ts      (já existe; rótulos e descrições dos perfis ADMIN, OPERADOR, FINANCEIRO)
  organizacao.ts status do membro, situação do convite
src/app/layout/
  seletor-organizacao.tsx (selo "Bloqueada"), layout-principal.tsx (aviso de bloqueio)
src/app/tempo-real/use-eventos-tempo-real.ts (entrada `organizacao.atualizada`)
```

Os mapas de escopo de chave, evento de webhook e status de entrega ficam em
`src/funcionalidades/organizacao/` (só esta funcionalidade os usa). Os rótulos de perfil
sobem para `compartilhado/dominio/perfis.ts` porque o seletor de organização, o menu do
usuário e esta tela os usam.

`DialogoSegredoUnico` (exibir chave ou segredo uma vez, com `BotaoCopiar`, aviso e "Já
copiei") é usado três vezes nesta funcionalidade (chave criada, webhook criado, segredo
rotacionado); fica em `componentes/` da funcionalidade e é composto só de `Modal`,
`CaixaCodigo` ou `Entrada` somente leitura, `BotaoCopiar` e `Aviso`.

### Fluxos

1. **Formulário da organização**: `GET /v1/organizacao` alimenta o React Hook Form; ao
   salvar, compara com os valores originais e envia só os campos sujos; o documento é
   enviado só com dígitos (a API aceita com ou sem máscara); o telefone é exibido como
   `+55 (11) 98888-7777` e enviado como `+5511988887777`, ou `null` quando apagado.
2. **Mutação de membro**: abre diálogo → mutação → em sucesso, invalida `/v1/membros` (e
   `/v1/sessao` quando `voce`); em `ORGANIZACAO_SEM_ADMIN_ATIVO`, mantém o diálogo com o
   `Aviso`. A API também publica `organizacao.atualizada`, que invalida os mesmos recursos
   (RF05); a invalidação local garante a atualização mesmo sem SSE.
3. **Segredo uma vez**: a mutação de criação (ou rotação) é declarada com `gcTime: 0`; o
   `Modal` lê `data` da própria mutação; "Já copiei", `Esc` ou fechar chamam `reset()` e só
   então invalidam a lista. Nenhum `setQueryData` com o segredo.
4. **Entregas**: a lista usa `useFiltrosUrl` (`status`, `tipoEvento`, `pagina`); o detalhe da
   entrega é uma consulta habilitada só com a `Gaveta` aberta.

### Contratos (API / dados)

Tipos, esquemas Zod e hooks vêm do Orval (`pnpm api:gerar`), nunca escritos à mão. As
mutações desta spec não movimentam dinheiro: nenhuma usa `Idempotency-Key`.

**Rotas consumidas**

| Rota | Permissão (API) | Uso no app |
|---|---|---|
| `GET /v1/sessao` | sessão | `organizacoes[].status`, `organizacaoAtiva.exigeSegundoFator` |
| `PUT /v1/sessao/organizacao-ativa` | sessão | troca de organização (seletor da 001; erro 404) |
| `GET /v1/organizacao` | `organizacao:ler` | formulário de configurações |
| `PATCH /v1/organizacao` | `organizacao:editar` (2FA) | salvar dados |
| `GET /v1/membros` | `equipe:gerenciar` (2FA) | aba Membros (`pagina`, `tamanho`, `status`, `perfil`) |
| `PATCH /v1/membros/{id}` | `equipe:gerenciar` | alterar perfil |
| `POST /v1/membros/{id}/desativar` | `equipe:gerenciar` | desativar acesso |
| `POST /v1/membros/{id}/reativar` | `equipe:gerenciar` | reativar acesso |
| `DELETE /v1/membros/{id}` | `equipe:gerenciar` | remover da organização |
| `GET /v1/convites` | `equipe:gerenciar` | aba Convites (`pagina`, `tamanho`, `situacao`) |
| `POST /v1/convites` | `equipe:gerenciar` | convidar |
| `POST /v1/convites/{id}/reenviar` | `equipe:gerenciar` | reenviar convite |
| `POST /v1/convites/{id}/cancelar` | `equipe:gerenciar` | cancelar convite |
| `GET /v1/integracoes/chaves-api` | `integracoes:gerenciar` (2FA) | aba Chaves de API |
| `POST /v1/integracoes/chaves-api` | `integracoes:gerenciar` | criar chave |
| `POST /v1/integracoes/chaves-api/{id}/revogar` | `integracoes:gerenciar` | revogar chave |
| `GET /v1/integracoes/webhooks` | `integracoes:gerenciar` | aba Webhooks |
| `POST /v1/integracoes/webhooks` | `integracoes:gerenciar` | cadastrar webhook |
| `GET /v1/integracoes/webhooks/{id}` | `integracoes:gerenciar` | detalhe |
| `PATCH /v1/integracoes/webhooks/{id}` | `integracoes:gerenciar` | editar, ativar e desativar |
| `DELETE /v1/integracoes/webhooks/{id}` | `integracoes:gerenciar` | remover |
| `POST /v1/integracoes/webhooks/{id}/segredo/rotacionar` | `integracoes:gerenciar` | rotacionar segredo |
| `POST /v1/integracoes/webhooks/{id}/testar` | `integracoes:gerenciar` | enviar teste |
| `GET /v1/integracoes/webhooks/{id}/entregas` | `integracoes:gerenciar` | entregas (`status`, `tipoEvento`, `pagina`, `tamanho`) |
| `GET /v1/integracoes/webhooks/{id}/entregas/{entregaId}` | `integracoes:gerenciar` | detalhe da entrega |
| `POST /v1/integracoes/webhooks/{id}/entregas/{entregaId}/reenviar` | `integracoes:gerenciar` | reenviar entrega |
| `GET /v1/eventos` (SSE) | `organizacao:ler` | evento `organizacao.atualizada` |

Formas usadas (das specs 003 e 009 da API): `Organizacao { id, nome, documento: { tipo,
numero }, emailContato, telefone, status, criadoEm }`; `Membro { id, usuarioId, nome,
email, perfil, status, ultimoAcessoEm, criadoEm, voce }`; `Convite { id, email, perfil,
situacao, convidadoPor: { usuarioId, nome }, expiraEm, ultimoEnvioEm, envios, aceitoEm,
criadoEm }`; `ChaveApiResposta { id, nome, prefixo, escopos, ipsPermitidos, situacao,
criadaPor, criadaEm, revogadaEm, ultimoUsoEm, ultimoUsoIp }`; `ChaveApiCriadaResposta`
(acrescenta `chave` e `aviso`); `WebhookResposta { id, url, descricao, eventos, ativo,
falhasSeguidas, desativadoMotivo, desativadoEm, criadoEm, atualizadoEm }`;
`WebhookCriadoResposta` (acrescenta `segredo`); rotação `{ segredo }`; teste e reenvio
`202 { entregaId }`.

**Rótulos (mapas únicos)**

| Enum | Valores e rótulos |
|---|---|
| Perfil | `ADMIN` "Administrador", `OPERADOR` "Operador", `FINANCEIRO` "Financeiro" (descrições do protótipo: "Acesso total, incluindo equipe, integrações e financeiro."; "Cria e acompanha pedidos, sem acesso financeiro."; "Gerencia carteira e extrato, sem comprar números.") |
| Status do membro | `ATIVO` "Ativo" (verde), `DESATIVADO` "Desativado" (neutro) |
| Situação do convite | `PENDENTE` "Convite pendente" (âmbar), `EXPIRADO` "Expirado" (neutro), `ACEITO` "Aceito" (verde), `CANCELADO` "Cancelado" (neutro) |
| Status da organização | `ATIVA` "Ativa" (verde), `BLOQUEADA` "Bloqueada" (vermelho) |
| Escopo da chave | `NUMEROS_COMPRAR` "Comprar números, cancelar e pedir novo SMS", `PEDIDOS_LER` "Consultar pedidos", `CARTEIRA_LER` "Consultar saldo" |
| Situação da chave | `ATIVA` "Ativa" (verde), `REVOGADA` "Revogada" (neutro) |
| Evento de webhook | `pedido.numero_obtido` "Número obtido", `pedido.codigo_recebido` "Código recebido", `pedido.cancelado` "Pedido cancelado", `pedido.expirado` "Pedido expirado", `carteira.recarga_confirmada` "Recarga confirmada", `webhook.teste` "Teste" (só nas entregas) |
| Status da entrega | `PENDENTE` "Pendente" (âmbar, pulsante), `ENTREGUE` "Entregue" (verde), `FALHOU` "Falhou" (vermelho) |

**Validação no app (conveniência; a API decide)** — conforme os esquemas gerados: nome
da organização 2 a 120; e-mail até 254; telefone `+55` com 10 ou 11 dígitos; perfil do
enum; nome da chave 2 a 80; escopos 1 a 3; IPs 0 a 20 linhas não vazias (o formato de IP
ou faixa CIDR é validado pela API, `API_IPS_INVALIDOS`); URL até 2048; descrição até 120;
eventos 1 a 5.

**Tempo real** — o mapa `RECURSOS_POR_EVENTO` ganha
`'organizacao.atualizada': ['/v1/sessao', '/v1/organizacao', '/v1/membros']`.

**Erros tratados na tela** — `ORGANIZACAO_NAO_ENCONTRADA` (404), `ORGANIZACAO_BLOQUEADA`
(403), `ORGANIZACAO_MEMBRO_NAO_ENCONTRADO` (404, recarrega a lista),
`ORGANIZACAO_MEMBRO_JA_ATIVO` e `ORGANIZACAO_MEMBRO_JA_DESATIVADO` (409, recarrega a
lista), `ORGANIZACAO_SEM_ADMIN_ATIVO` (422), `ORGANIZACAO_CONVITE_*` da spec 003 da API,
`ACESSO_SEGUNDO_FATOR_OBRIGATORIO` (403, tratado pela spec 002), `API_LIMITE_CHAVES`,
`API_IPS_INVALIDOS`, `API_CHAVE_NAO_ENCONTRADA`, `WEBHOOK_URL_NAO_PERMITIDA`,
`WEBHOOK_LIMITE`, `WEBHOOK_NAO_ENCONTRADO` (404, `EstadoVazio` "Webhook não encontrado"
com volta à lista), `WEBHOOK_ENTREGA_NAO_ENCONTRADA`, `WEBHOOK_INATIVO`, validação 400 com
`erros`. Sempre com o `detail` e o `rastreio` da API.

### Integrações externas

Nenhuma. O app só fala com a `wabazsms-api`. A documentação da API (`/v1/docs`) é aberta
em nova aba.

## Dependências

- Spec 001 do app (casca, catálogo, `cliente-http.ts`, SSE, `useFiltrosUrl`).
- Spec 002 do app (cliente Orval gerado, contrato real da sessão, seletor ajustado ao
  `200 SessaoAtual`, guarda `exigirSegundoFator`, tela `/conta/seguranca`).
- Specs 003 e 009 da API (rotas acima) e o `openapi.json` exportado com elas.

## Decisões técnicas (ADRs)

### ADR-001 — Toda a área `/organizacao/*` atrás da guarda de 2FA (atende: RF40)
- **Contexto:** `organizacao:editar`, `equipe:gerenciar` e `integracoes:gerenciar` exigem 2FA
  (ADR-002 da spec 003 da API); sem 2FA o Admin receberia 403 em toda chamada da área.
- **Decisão:** as quatro rotas desta spec usam a guarda `exigirSegundoFator` da spec 002,
  que leva à tela de orientação enquanto `organizacaoAtiva.exigeSegundoFator` for `true`.
- **Motivo:** o Admin entende o que fazer antes de ver uma tela vazia de erros. Mostrar a
  página e tratar cada 403 (descartado) multiplica avisos e chamadas recusadas.
- **Consequências:** a leitura dos dados da organização (`organizacao:ler`, sem 2FA)
  também fica atrás da guarda nesta tela; não há outra tela que precise dela.

### ADR-002 — Selo e aviso de organização bloqueada a partir da sessão (atende: RF01, RF03, RF04)
- **Contexto:** `SessaoAtual.organizacoes[]` traz `status`, mas `organizacaoAtiva` não traz;
  com a organização bloqueada, toda rota de organização responde 403
  `ORGANIZACAO_BLOQUEADA` (spec 003 e 010 da API) e a sessão continua válida.
- **Decisão:** o status da organização ativa é lido do item de `organizacoes` com o mesmo
  `id`; o seletor mostra o selo "Bloqueada"; o layout mostra o `Aviso` fixo; o tratamento
  global de 403 `ORGANIZACAO_BLOQUEADA` mostra o `detail`, recarrega a sessão e não
  navega.
- **Motivo:** uma fonte só (a sessão) e nenhuma chamada extra. Impedir a troca para uma
  organização bloqueada (descartado) esconderia do membro o motivo e o caminho de contato.
- **Consequências:** o aviso só aparece depois de a sessão ser recarregada; o 403 da
  primeira chamada recusada dispara essa recarga.

### ADR-003 — Envio só dos campos alterados e `BarraSalvar` (atende: RF07, RF08)
- **Contexto:** `PATCH /v1/organizacao` grava só os campos enviados e exige ao menos um; o
  protótipo usa a barra "Você tem alterações não salvas.".
- **Decisão:** o formulário compara com os valores carregados e envia só os sujos; o botão
  "Salvar" só existe dentro da `BarraSalvar`, que aparece quando há alteração.
- **Motivo:** evita sobrescrever alteração simultânea de outro Admin em campo não tocado e
  segue o protótipo. Enviar o formulário inteiro (descartado) gera auditoria com campos que
  não mudaram.
- **Consequências:** o teste cobre que um formulário sem alteração não chama a API.

### ADR-004 — Rótulos e descrições de perfil sobem para `compartilhado/dominio/perfis.ts` (atende: RF10, RF11, RF17)
- **Contexto:** a tela de equipe, o seletor de organização e o menu do usuário exibem o
  perfil; o arquivo `perfis.ts` da 001 já tem rótulos.
- **Decisão:** acrescentar ao mapa de perfis a descrição de cada perfil (textos do
  protótipo, com "pedidos" no lugar de "ativações"), com os enums em maiúsculas do Orval.
- **Motivo:** um mapa só para o mesmo enum (constituição, seção 4). Mapa local (descartado)
  duplicaria rótulos.
- **Consequências:** mudar o texto de um perfil muda em todas as telas.

### ADR-005 — Segredo mostrado uma vez pela própria mutação, sem cache (atende: RF22, RF23, RF28, RF33, RNF01)
- **Contexto:** RF-API-03 e a skill `seguranca` exigem que chave e segredo apareçam uma vez e
  sumam; o TanStack Query guarda resultados de mutação no `MutationCache`.
- **Decisão:** mutações de criação de chave, criação de webhook e rotação de segredo com
  `gcTime: 0`; o `DialogoSegredoUnico` lê `data` da mutação e, ao fechar, chama `reset()`
  antes de invalidar a lista; sem `setQueryData` com o valor.
- **Motivo:** o valor some da memória do app no fechamento. Guardar num `useState` de página
  (descartado) mantém o valor vivo enquanto a página estiver aberta.
- **Consequências:** se o Admin fechar sem copiar, precisa revogar e criar outra chave (ou
  rotacionar o segredo); o texto do `Modal` diz isso.

### ADR-006 — Entregas de webhook atualizadas por botão, sem consulta periódica (atende: RF34, RF36, RF38, RNF04)
- **Contexto:** a API não publica evento SSE de entrega de webhook e a skill `consumo-api`
  desaconselha consulta periódica.
- **Decisão:** botão "Atualizar" na lista de entregas e invalidação depois de testar e de
  reenviar; sem `refetchInterval`.
- **Motivo:** o Admin olha as entregas sob demanda; consulta periódica (descartada) gasta
  requisições do limite e não há requisito de tempo real para entregas.
- **Consequências:** o resultado de um teste aparece quando o Admin atualiza; registrado
  como lacuna do contrato (evento SSE de entrega).

### ADR-007 — Corpo da entrega como texto pré-formatado (atende: RF37, RNF02)
- **Contexto:** o corpo enviado é JSON gerado pela API, mas a constituição proíbe renderizar
  HTML vindo da API.
- **Decisão:** exibir o corpo num bloco de texto mono (token `--fonte-mono`) com quebra de
  linha, reformatado com indentação quando for JSON válido e mostrado como veio quando não
  for, sempre como texto do React.
- **Motivo:** legível para o integrador e sem risco de injeção. Visualizador de JSON com
  dependência (descartado) não é exigido por nenhum requisito.
- **Consequências:** nenhuma dependência nova.

### ADR-008 — Campos do protótipo sem contrato ficam de fora (atende: RF06)
- **Contexto:** o protótipo mostra site, e-mail financeiro, dados do perfil, preferências e
  notificações por e-mail e push; a API (spec 003) só tem nome, documento, e-mail de
  contato e telefone; o convite do protótipo tem nome e mensagem que a API não aceita.
- **Decisão:** a tela de configurações tem só os quatro campos do contrato; o convite tem só
  e-mail e perfil. Dados do usuário ficam em `/conta` (spec 002).
- **Motivo:** não inventar campo nem rota (constituição, seção 3). Campos decorativos sem
  gravação (descartados) seriam dado falso.
- **Consequências:** registrado em "Fora do escopo" e como lacuna para o produto decidir.

### ADR-009 — Detalhes de tela das integrações definidos na execução (atende: RF24, RF31, RF32, RF35, RF37, RF38)
- **Decisão:**
  - as tentativas da entrega aparecem na gaveta com `LinhaDoTempo`, não com `TabelaDados`;
  - o corpo da entrega não tem rolagem própria e ganha o botão "Copiar corpo";
  - "Reenviar" fica escondido para entrega `PENDENTE`;
  - erros de reenviar, testar e ligar ou desligar o webhook vão em toast, com `detail` e rastreio;
  - o interruptor "Ativo" grava no cache a resposta do `PATCH` (sem segredo) e invalida a lista;
  - remover o webhook apaga a consulta do detalhe antes de navegar;
  - revogar uma chave que já sumiu (404) fecha a confirmação, mostra o toast e recarrega;
  - edição sem alteração fecha sem chamar a API;
  - os IPs são validados no app só em quantidade (até 20) e tamanho (até 64), e o formato fica com a API;
  - o botão de criar no cabeçalho acompanha a aba, que fica na URL (`?aba=chaves|webhooks`);
  - os mapas de escopo, evento e status ficam em `funcionalidades/organizacao/dominio/integracoes.ts`.
- **Motivo:**
  - **Gaveta:** com 440 px a tabela rolava sem conteúdo focável, e o axe acusou `scrollable-region-focusable`.
  - **Reenviar e erros:** a API responde 409 ao reenviar uma entrega `PENDENTE`, e os textos e erros seguem o mesmo padrão das telas de equipe.

### ADR-010 — Ajustes ao contrato real da API de integrações (atende: RF25, RF29, RF36, RF38)
- **Decisão:**
  - o reenvio trata também 409 `WEBHOOK_ENTREGA_EM_ANDAMENTO` e 422 `WEBHOOK_INATIVO`, em toast;
  - o limite de webhooks (`WEBHOOK_LIMITE`) é tratado no cadastro e, se vier, na edição;
  - o limite de 2048 caracteres da URL fica com a API;
  - as listas de chaves e webhooks não têm paginação, porque a API devolve só `{ itens }`;
  - as tentativas vêm de `historicoTentativas`;
  - um 400 de validação de IPs sem campo conhecido cai no aviso geral, e `API_IPS_INVALIDOS` vai para o campo IPs.
- **Motivo:** o contrato publicado vale sobre o texto da spec.

### ADR-011 — Fim do "em breve" em `/organizacao/api` (atende: RF21 a RF39)
- **Decisão:** `/organizacao/api` passa a ter as abas "Chaves de API" e "Webhooks". A rota de detalhe `organizacao/api/webhooks/:idWebhook` é registrada atrás da guarda de 2FA, e o estado "em breve" é removido. Isso substitui a ADR-034 do `prd.md`.
- **Motivo:** a spec 009 da API publicou as rotas de chaves e webhooks, que eram o motivo do bloqueio.

## Riscos e trade-offs

- Admin rebaixa o próprio perfil e perde acesso à tela → a sessão é recarregada e a guarda
  de perfil leva a `/`; a regra do último Admin impede a organização ficar sem Admin.
- Admin fecha o `Modal` sem copiar a chave → texto explícito e caminho de revogar e criar
  outra (ADR-005).
- Entregas desatualizadas na tela → botão "Atualizar" (ADR-006).
- Diferença entre os nomes do Orval e os desta spec → os nomes da spec são os dos campos da
  API; os hooks reais vêm do `operationId` gerado.

### Lacunas do contrato da API

1. Não há evento SSE de entrega de webhook (ADR-006): o app atualiza sob demanda.
2. `organizacaoAtiva` em `SessaoAtual` não traz `status`; o app usa o item de
   `organizacoes` (ADR-002).
3. Não há rota para editar nome, escopos ou IPs de uma chave de API existente (só criar e
   revogar).
4. Campos do protótipo sem contrato: site e e-mail financeiro da organização, nome e
   mensagem no convite, preferências e notificações por canal (ADR-008).

## Critérios de aceitação

- [x] (RF01) Com uma sessão em que uma das organizações tem `status: BLOQUEADA`, o seletor DEVE exibir o selo "Bloqueada" só nela. _(Vitest, `seletor-organizacao.spec.tsx`)_
- [x] (RF02) QUANDO `PUT /v1/sessao/organizacao-ativa` responder 404 `ORGANIZACAO_NAO_ENCONTRADA`, o app DEVE exibir o `detail` em toast, chamar `GET /v1/sessao` de novo e permanecer na página. _(Vitest com MSW)_
- [x] (RF03) ENQUANTO a organização ativa estiver bloqueada na sessão, o layout DEVE exibir "Esta organização está bloqueada. Fale com o suporte.". _(Vitest, `layout-principal.spec.tsx`)_
- [x] (RF04) QUANDO uma consulta responder 403 `ORGANIZACAO_BLOQUEADA`, o app NÃO DEVE navegar para `/entrar` e DEVE recarregar a sessão. _(Vitest, `tratar-erro-global.spec.ts`)_
- [x] (RF05) QUANDO o SSE entregar `organizacao.atualizada`, as consultas `/v1/sessao`, `/v1/organizacao` e `/v1/membros` DEVEM ser invalidadas. _(Vitest, `use-eventos-tempo-real.spec.tsx`)_
- [x] (RF06, RF07) QUANDO o nome for alterado, a `BarraSalvar` DEVE aparecer; "Descartar" DEVE restaurar o valor da API e esconder a barra. _(Vitest)_
- [x] (RF08) QUANDO só o telefone for apagado e salvo, o corpo do `PATCH /v1/organizacao` DEVE ser exatamente `{ "telefone": null }`; sem alteração, nenhuma chamada DEVE ser feita. _(Vitest com MSW)_
- [x] (RF09) SE o documento tiver dígitos verificadores inválidos, o campo DEVE mostrar "Confira o CPF ou CNPJ: os dígitos não batem." sem chamar a API; SE a API devolver 400 com `erros: [{ campo: "emailContato", ... }]`, a mensagem DEVE aparecer no campo e-mail. _(Vitest)_
- [x] (RF10) A tabela de membros DEVE exibir "Maria Souza (você)" para o membro com `voce: true` e aplicar `?status=DESATIVADO` da URL na consulta. _(Vitest com MSW)_
- [x] (RF11) QUANDO o perfil do próprio usuário for alterado, o app DEVE chamar `PATCH /v1/membros/{id}` com `{ "perfil": "OPERADOR" }` e invalidar `/v1/membros` e `/v1/sessao`. _(Vitest com MSW)_
- [x] (RF12, RF15) O `MenuAcoes` de um membro `ATIVO` DEVE oferecer "Desativar acesso" e não "Reativar acesso"; a confirmação DEVE conter "As sessões abertas dessa pessoa serão encerradas na hora." e chamar `POST /v1/membros/{id}/desativar`. _(Vitest)_
- [x] (RF13) QUANDO "Remover da organização" for confirmado, o app DEVE chamar `DELETE /v1/membros/{id}` e exibir "Usuário removido da organização.". _(Vitest com MSW)_
- [x] (RF14) SE a API responder 422 `ORGANIZACAO_SEM_ADMIN_ATIVO`, o diálogo DEVE continuar aberto com o `detail` num `Aviso` de erro e o código de rastreio. _(Vitest com MSW)_
- [x] (RF16) A aba Convites DEVE listar os convites com o selo da situação e aplicar `?situacao=PENDENTE` na consulta. _(Vitest com MSW)_
- [x] (RF17) QUANDO o convite for enviado com e-mail e perfil, o app DEVE chamar `POST /v1/convites` com `{ email, perfil }`, fechar o diálogo e exibir "Convite enviado.". _(Vitest com MSW)_
- [x] (RF18) SE a API responder 409 `ORGANIZACAO_CONVITE_PENDENTE_EXISTENTE`, o `detail` DEVE aparecer no campo e-mail. _(Vitest com MSW)_
- [x] (RF19) SE o reenvio responder 429 `ORGANIZACAO_CONVITE_REENVIO_MUITO_CEDO`, o `detail` DEVE aparecer em toast de erro. _(Vitest com MSW)_
- [x] (RF20) QUANDO "Cancelar convite" for confirmado, o app DEVE chamar `POST /v1/convites/{id}/cancelar` e a linha DEVE passar a "Cancelado". _(Vitest com MSW)_
- [x] (RF21) A tabela de chaves NÃO DEVE conter nenhum valor além do `prefixo` para identificar a chave. _(Vitest)_
- [x] (RF22, RF23, RNF01) QUANDO a chave for criada, o `Modal` DEVE mostrar a `chave` e o `aviso`; depois de "Já copiei", o texto da chave NÃO DEVE existir no documento nem em nenhuma entrada do `QueryCache` e do `MutationCache`. _(Vitest)_
- [x] (RF24) QUANDO "Revogar" for confirmado, o app DEVE chamar `POST /v1/integracoes/chaves-api/{id}/revogar` e a linha DEVE mostrar "Revogada". _(Vitest com MSW)_
- [x] (RF25) SE a criação responder 400 `API_IPS_INVALIDOS`, o `detail` DEVE aparecer no campo IPs. _(Vitest com MSW)_
- [x] (RF26) O link "Documentação da API" DEVE apontar para `VITE_API_URL` + `/v1/docs` com `target="_blank"` e `rel="noopener noreferrer"`. _(Vitest)_
- [x] (RF27, RF28) QUANDO o webhook for cadastrado, o `segredo` DEVE aparecer uma vez com `BotaoCopiar` e sumir do documento ao fechar. _(Vitest)_
- [x] (RF29) SE a API responder 400 `WEBHOOK_URL_NAO_PERMITIDA`, o `detail` DEVE aparecer no campo URL. _(Vitest com MSW)_
- [x] (RF30) Com `ativo: false`, `desativadoMotivo` preenchido e `falhasSeguidas: 10`, o detalhe DEVE exibir o motivo e "10 entregas seguidas falharam.". _(Vitest)_
- [x] (RF31) QUANDO o `Interruptor` "Ativo" for ligado, o app DEVE chamar `PATCH /v1/integracoes/webhooks/{id}` com `{ "ativo": true }`. _(Vitest com MSW)_
- [x] (RF32) QUANDO só a descrição for editada, o corpo do `PATCH` DEVE conter só `descricao`. _(Vitest com MSW)_
- [x] (RF33) QUANDO "Rotacionar segredo" for confirmado, o novo segredo DEVE aparecer uma vez com o aviso "O segredo atual deixa de valer: atualize o seu sistema com o novo.". _(Vitest com MSW)_
- [x] (RF34) QUANDO "Enviar teste" for usado, o app DEVE chamar `POST /v1/integracoes/webhooks/{id}/testar`, exibir o toast e invalidar as entregas; SE responder 422 `WEBHOOK_INATIVO`, DEVE exibir o `detail`. _(Vitest com MSW)_
- [x] (RF35) QUANDO "Remover webhook" for confirmado, o app DEVE chamar `DELETE /v1/integracoes/webhooks/{id}` e navegar para `/organizacao/api?aba=webhooks`. _(Vitest)_
- [x] (RF36) A lista de entregas DEVE aplicar `?status=FALHOU` na consulta e "Atualizar" DEVE refazer a consulta. _(Vitest com MSW)_
- [x] (RF37, RNF02) QUANDO a entrega tiver corpo com o texto `script`, a `Gaveta` DEVE exibi-lo como texto, sem criar elemento `script` no documento. _(Vitest)_
- [x] (RF38) QUANDO "Reenviar" for usado, o app DEVE chamar `POST .../entregas/{entregaId}/reenviar` e exibir "Entrega reenviada.". _(Vitest com MSW)_
- [x] (RF39) O detalhe do webhook DEVE exibir a instrução com "X-WabazSMS-Assinatura" e "HMAC-SHA256". _(Vitest)_
- [x] (RF40) QUANDO um Admin com `exigeSegundoFator: true` abrir `/organizacao/equipe`, o app DEVE ir para `/conta/seguranca?obrigatoria=1&voltar=%2Forganizacao%2Fequipe`. _(Vitest, roteador)_
- [x] (RNF03) Os testes de componente DEVEM localizar diálogos, menus e interruptores por papel e nome acessível. _(Vitest)_
- [x] (RNF05) `pnpm check` DEVE passar com cobertura ≥ 80%.

## Plano de implementação

1. Mapas de rótulos: descrições em `compartilhado/dominio/perfis.ts`; `organizacao.ts`
   (status do membro, situação do convite, status da organização); mapas locais de escopo,
   evento e status de entrega; testes.
2. Bloqueio e troca de organização: selo no seletor, `Aviso` no layout, 404 na troca, 403
   `ORGANIZACAO_BLOQUEADA` no tratamento global, entrada `organizacao.atualizada` no mapa
   SSE; testes.
3. Rotas da funcionalidade com a guarda `exigirSegundoFator` e as quatro páginas
   (`PaginaEmConstrucao` some); teste de roteador.
4. Configurações: esquema, formulário, envio dos campos sujos, `BarraSalvar`; testes.
5. Equipe, aba Membros: tabela com filtros, `MenuAcoes`, diálogos de perfil, desativar,
   reativar e remover; testes.
6. Equipe, aba Convites: tabela, diálogo de convite, reenviar e cancelar; testes.
7. `DialogoSegredoUnico` e a aba Chaves de API (lista, criar, revogar, link da
   documentação); testes do descarte do segredo.
8. Aba Webhooks e diálogo de novo webhook; testes.
9. Detalhe do webhook: dados, `Interruptor`, editar, rotacionar, testar, remover, instrução
   de assinatura; testes.
10. Entregas: tabela com filtros e "Atualizar", `Gaveta` com tentativas e corpo, reenviar;
    testes.
11. `pnpm check` e conferência visual no navegador contra o protótipo (Equipe e
    Configurações).

## Skills relacionadas

- `.agents/skills/arquitetura/` — pasta `funcionalidades/organizacao`, rotas, mapas em
  `compartilhado/dominio`.
- `.agents/skills/componentes-design/` — `TabelaDados`, `Abas`, `Modal`, `Gaveta`,
  `BarraSalvar`, `MenuAcoes`, acessibilidade.
- `.agents/skills/formularios-erros/` — esquemas Zod, erros por campo, `Aviso` com
  rastreio, `BarraSalvar`.
- `.agents/skills/consumo-api/` — hooks gerados, invalidação, SSE.
- `.agents/skills/seguranca/` — segredo mostrado uma vez, links externos, guarda como
  conveniência.
- `.agents/skills/convencoes/` — nomes, datas.
- `.agents/skills/tecnologias/tanstack-query/`, `tecnologias/react-router/`,
  `tecnologias/orval/`, `tecnologias/vitest/` — consultas, rotas, cliente gerado e testes.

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
