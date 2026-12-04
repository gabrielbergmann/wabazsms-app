# Spec 002 — Acesso e conta (cadastro, login, 2FA, senha, sessões, convites e contrato real)

> Spec de feature (Spec-Driven Development). Descreve o **o quê** e o **porquê** antes do
> código. Deriva do PRD do produto (`../wabazsms-docs/prd.md`), do PRD técnico
> (`.spec/prd.md`), da spec 001 do app, das specs 001, 002, 003 e 010 da API
> (`../wabazsms-api/.spec/specs/`), do guia `../wabazsms-docs/guias/integracoes/cloudflare-turnstile.md`
> e do protótipo. Escrita sem rodada de perguntas, a pedido do Gabriel (02/12/2026, 23h58:
> "não é para me perguntar nada"): as decisões que faltavam foram tomadas pela recomendação
> técnica mais simples e estão registradas como ADRs.

| Campo | Valor |
|-------|-------|
| ID | 002 |
| Slug | `acesso-conta` |
| Status | Concluída |
| Criada em | 2026-12-03 |
| Atualizada em | 2026-12-03 |
| Responsável | Gabriel (decisões provisórias do agente) |

## Objetivo

Deixar qualquer pessoa entrar no WabazSMS com segurança: criar conta com CPF ou CNPJ,
confirmar o e-mail, entrar por e-mail e senha ou pelo Google, passar pelo segundo fator,
redefinir a senha, completar o cadastro, cuidar da própria conta (2FA com QR Code e códigos
de recuperação, sessões ativas) e aceitar convites de outras organizações. Também troca o
contrato provisório da spec 001 pelo cliente gerado do OpenAPI real, base de todas as specs
seguintes (RF-AUT-01 a RF-AUT-12, RF-ORG-03, RNF-06 e RNF-14 do PRD).

## Contexto

A spec 001 do app entregou a casca: layouts de acesso e principal, guardas `exigirSessao`,
`exigirCadastroCompleto` e `levarAoInicioCerto`, tratamento global de erro (401 leva a
`/entrar?voltar=`), SSE global, catálogo de componentes e as rotas de acesso com
"Em construção" (`/entrar`, `/cadastro`, `/redefinir-senha`, `/dois-fatores`,
`/confirmar-email`, `/completar-cadastro`, `/conta`). Como a API ainda não tinha OpenAPI, a
001 usou `src/compartilhado/api/contrato-provisorio.ts`, escrito à mão, com perfis em
minúsculas, saldo em `/v1/carteira/saldo`, sair por `DELETE /v1/sessao` e notificações
simplificadas.

Na API, a spec 002 define cadastro, confirmação de e-mail, login com Turnstile, Google OIDC,
desafio de segundo fator, redefinição de senha, sessões em Redis com cookie
`wabazsms_sessao` e 2FA TOTP com dez códigos de recuperação; a spec 003 acrescenta convites,
permissões na `SessaoAtual` (`organizacaoAtiva.permissoes`, `organizacaoAtiva.exigeSegundoFator`,
`usuario.permissoesPlataforma`), troca de organização ativa, notificações e o SSE
`GET /v1/eventos` com `sessao.encerrada`; a spec 010 exige 2FA verificada em `/v1/plataforma/*`.

O protótipo não tem telas de acesso; tem em "Configurações" as seções "Dados do perfil",
"Segurança" (senha, 2FA, sessões ativas), "Preferências" e "Notificações". Esta spec segue o
visual do protótipo (layout de acesso da 001, cartões, tabelas) e só o que a API oferece.

As specs 003 a 008 do app dependem desta: ela gera o cliente, cria a guarda
`exigirSegundoFator`, a tela de orientação da 2FA e a infraestrutura do Playwright integrado.

## Escopo

**Dentro do escopo**
- Geração do cliente Orval (`pnpm api:gerar`) e remoção de `contrato-provisorio.ts`, com a
  casca da 001 ajustada ao contrato real (sessão, saldo, sair, troca de organização,
  notificações do sino, perfis em maiúsculas, tipos das fixtures do e2e).
- Telas `/entrar`, `/entrar/segundo-fator`, `/cadastro` (com `?convite=`), `/confirmar-email`
  (com e sem token), `/esqueci-senha`, `/redefinir-senha`, `/completar-cadastro`,
  `/convites/aceitar`, `/conta`, `/conta/seguranca` e `/conta/sessoes`.
- Desafio Cloudflare Turnstile (renderização explícita) no cadastro, no login e no
  "esqueci a senha"; botão do Google só quando a API disser que está ativo.
- 2FA: ativação com QR Code, códigos de recuperação mostrados uma vez, novos códigos e
  desativação.
- Guarda `exigirSegundoFator` (aplicada a `/organizacao/*` e `/plataforma/*`), orientação em
  `/conta/seguranca?obrigatoria=1`, aviso no layout e tratamento global dos 403 de 2FA.
- Evento SSE `sessao.encerrada`.
- CSP do nginx para o Turnstile e variável `VITE_TURNSTILE_CHAVE_SITE`.
- Componente `QrCode` em `src/compartilhado/ui` (dependência `uqr` 0.1.3).
- Playwright integrado (`pnpm test:e2e:integrado`) contra a API local em modo simulado, com
  stub do Turnstile, leitura do Mailpit e `criarContaDeTeste()`; `@axe-core/playwright`.

**Fora do escopo**
- Alterar senha informando a senha atual, editar nome, e-mail, foto, cargo ou telefone,
  preferências de idioma, fuso, moeda e densidade, e preferências de notificação: o
  protótipo tem, a API não oferece rota (ADR-006). A senha muda pelo fluxo de redefinição.
- Trocar o e-mail de uma conta com e-mail errado (sem rota na API).
- Vincular ou desvincular o Google pela tela de conta (a API vincula no login, RF-AUT-04).
- Login por passkey, SMS ou e-mail mágico; "lembrar este dispositivo".
- Gestão de convites pelo Admin (lista, reenviar, cancelar): spec 005 do app.
- Página de notificações e mudanças no conteúdo do sino além do contrato real: spec 003.
- Seletor de organização além da troca já entregue pela 001 (só o retorno real muda aqui).
- Telas da plataforma e da organização em si: specs 005 e 008 (esta só aplica a guarda).
- Aceite dos Termos de uso da carteira: spec 004 (o cadastro não pede aceite de termos).
- Chamar Google, Turnstile ou provedores reais nos testes; usar credenciais do seed.

## Histórias de usuário

- **HU01** — Como visitante, quero criar uma conta com nome, e-mail, senha e CPF ou CNPJ,
  para começar a comprar números.
- **HU02** — Como usuário recém-cadastrado, quero confirmar meu e-mail pelo link e pedir um
  novo link se precisar, para liberar compras, recargas e landings.
- **HU03** — Como usuário, quero entrar com e-mail e senha ou com o Google, protegido contra
  robôs, para usar o app.
- **HU04** — Como usuário com verificação em duas etapas, quero informar o código do
  aplicativo ou um código de recuperação ao entrar, para concluir o login mesmo sem o
  celular.
- **HU05** — Como usuário que esqueceu a senha, quero receber um link e definir uma nova,
  para voltar a entrar.
- **HU06** — Como usuário que entrou pelo Google, quero informar meu CPF ou CNPJ, para
  completar o cadastro.
- **HU07** — Como usuário, quero ver meus dados e ativar, renovar códigos ou desativar a
  verificação em duas etapas, para proteger minha conta.
- **HU08** — Como usuário, quero ver e encerrar minhas sessões ativas, para cortar o acesso
  de um computador que não uso mais.
- **HU09** — Como pessoa convidada, quero aceitar o convite com a conta que já tenho ou
  criando uma, para trabalhar na organização que me convidou.
- **HU10** — Como Admin ou usuário da plataforma sem 2FA, quero ser levado a ativar a
  verificação antes das áreas sensíveis, para entender por que não consigo entrar nelas.
- **HU11** — Como usuário, quero que as telas reflitam o contrato real da API e que o app
  perceba quando minha sessão ou meu acesso acabam em outro lugar, para não agir com dados
  ou permissões velhos.

## Atores / Personas

| Ator | Papel nesta feature |
|------|---------------------|
| Visitante | Cria conta, entra, pede redefinição de senha, abre links de e-mail e de convite. |
| Usuário autenticado (Admin, Operador, Financeiro) | Confirma e-mail, completa cadastro, cuida da conta, aceita convites. |
| Admin | Precisa de 2FA verificada para organização, equipe, Meta e integrações. |
| Super Admin / Suporte | Precisa de 2FA ativa para `/plataforma/*`. |
| API WabazSMS | Autentica, decide permissões, envia e-mails e publica eventos SSE. |
| Cloudflare Turnstile | Emite o token do desafio no navegador; a API confere. |
| Google | Login OIDC, sempre pela API (o app só navega até `/v1/autenticacao/google/inicio`). |
| Mailpit (local) | Recebe os e-mails nos testes integrados. |

## Requisitos Funcionais (EARS)

Contrato real e casca

- **RF01** (HU11) — O app DEVE usar só tipos, esquemas Zod e hooks gerados pelo Orval a partir
  do OpenAPI da API; `src/compartilhado/api/contrato-provisorio.ts` e seu teste DEVEM deixar de
  existir. _(ubíquo)_
- **RF02** (HU11) — O app DEVE ler a sessão em `GET /v1/sessao`, o saldo do cabeçalho em
  `GET /v1/carteira`, sair por `POST /v1/autenticacao/sair`, trocar a organização ativa por
  `PUT /v1/sessao/organizacao-ativa` (gravando a `SessaoAtual` devolvida e invalidando as
  demais consultas) e usar no sino `GET /v1/notificacoes` (contador `totalNaoLidas`),
  `POST /v1/notificacoes/{id}/lida` e `POST /v1/notificacoes/marcar-todas-lidas`. _(ubíquo)_
- **RF03** (HU11) — O app DEVE decidir a visibilidade de menu e rotas pelos perfis em
  maiúsculas (`ADMIN`, `OPERADOR`, `FINANCEIRO`, `SUPER_ADMIN`, `SUPORTE`) e habilitar ações
  por `organizacaoAtiva.permissoes` e `usuario.permissoesPlataforma`. _(ubíquo)_
- **RF04** (HU11) — QUANDO o SSE entregar `sessao.encerrada`, o app DEVE: com motivo
  `SESSAO`, limpar o cache e ir para `/entrar` com o aviso "Sua sessão foi encerrada.";
  com motivo `MEMBRO`, recarregar a sessão, mostrar "Seu acesso a esta organização foi
  encerrado." e ir para `/`; com motivo `ORGANIZACAO_TROCADA`, recarregar a sessão,
  invalidar todas as consultas e mostrar "A organização ativa mudou em outra aba.". _(evento)_
- **RF05** (HU11) — O app DEVE registrar as rotas desta spec (tabela "Rotas do app"), retirar
  `/dois-fatores` e incluir `/entrar/segundo-fator`, `/esqueci-senha` e `/convites/aceitar` na
  lista de telas de acesso em que um 401 não leva de novo à entrada. _(ubíquo)_

Desafio Turnstile

- **RF06** (HU01, HU03, HU05) — O app DEVE exibir o desafio Turnstile em `/cadastro` (ação
  `cadastro`), `/entrar` e `/esqueci-senha` (ação `login`), carregando o script da Cloudflare
  só nessas telas; ENQUANTO não houver token válido, o botão de enviar DEVE ficar
  desabilitado com o texto "Conclua a verificação de segurança". _(ubíquo/estado)_
- **RF07** (HU01, HU03, HU05) — QUANDO a API responder a um envio que usou o token (sucesso ou
  erro), o app DEVE reiniciar o desafio antes de permitir novo envio; QUANDO o token vencer,
  o app DEVE descartá-lo e pedir a verificação de novo. _(evento)_
- **RF08** (HU01, HU03, HU05) — SE o script não carregar em 10 s ou o widget avisar erro,
  ENTÃO o app DEVE mostrar `Aviso` "Não foi possível carregar a verificação de segurança.
  Confira sua conexão ou bloqueadores de conteúdo e tente de novo." com o botão
  "Tentar de novo". _(indesejado)_

Cadastro

- **RF09** (HU01) — A tela `/cadastro` DEVE pedir nome, e-mail, senha e CPF ou CNPJ, validar
  no navegador com o esquema gerado do corpo de `POST /v1/autenticacao/cadastro` mais os
  dígitos verificadores do documento (`documentoValido`) e a regra "senha diferente do
  e-mail", e mostrar o erro abaixo de cada campo. _(ubíquo)_
- **RF10** (HU01) — QUANDO o visitante enviar dados válidos, o app DEVE chamar
  `POST /v1/autenticacao/cadastro` com `tokenTurnstile`; com `201`, DEVE gravar a
  `SessaoAtual` no cache e navegar para `/confirmar-email` (ou para `/` quando o e-mail já
  vier confirmado, caso do convite). _(evento)_
- **RF11** (HU01) — SE a API responder 400 com `erros[]`, ENTÃO o app DEVE pôr cada mensagem
  no campo correspondente e focar o primeiro; SE responder 409
  `IDENTIDADE_EMAIL_JA_CADASTRADO`, ENTÃO DEVE mostrar o erro no e-mail com os links
  "Entrar" e "Esqueci minha senha"; SE responder 403 `IDENTIDADE_ROBO_NAO_CONFIRMADO`, ENTÃO
  DEVE mostrar o `detail` e reiniciar o desafio. _(indesejado)_
- **RF12** (HU01, HU09) — ONDE `/cadastro` for aberta com `?convite=`, o app DEVE consultar
  `POST /v1/convites/consultar`, mostrar organização e perfil, preencher o e-mail do convite
  em modo só leitura e enviar `tokenConvite` no cadastro; SE a consulta responder 400
  `ORGANIZACAO_CONVITE_INVALIDO`, ENTÃO DEVE mostrar `Aviso` "Este convite é inválido ou
  venceu. Você pode criar sua conta mesmo assim." e seguir como cadastro comum. _(opcional/indesejado)_

Confirmação de e-mail

- **RF13** (HU02) — QUANDO `/confirmar-email?token=` for aberta, o app DEVE chamar
  `POST /v1/autenticacao/email/confirmar` uma única vez (também no modo estrito do React),
  mostrar "E-mail confirmado" e o botão "Continuar" (para `/`) se houver sessão no navegador
  ou "Entrar" (para `/entrar`) se não houver. _(evento)_
- **RF14** (HU02) — SE a confirmação responder 400 `IDENTIDADE_TOKEN_INVALIDO`, ENTÃO o app
  DEVE mostrar `EstadoVazio` "Este link de confirmação é inválido ou venceu." com "Reenviar
  e-mail" (com sessão) ou "Entrar para pedir um novo link" (sem sessão). _(indesejado)_
- **RF15** (HU02) — ENQUANTO `/confirmar-email` estiver aberta sem token, com sessão de e-mail
  não confirmado, o app DEVE mostrar o e-mail da sessão e os botões "Reenviar e-mail"
  (`POST /v1/autenticacao/email/reenviar-confirmacao`, toast "Enviamos um novo link para
  seu e-mail."), "Já confirmei" (recarrega a sessão e vai para `/` se confirmado) e "Sair";
  sem token e sem sessão, DEVE ir para `/entrar?voltar=%2Fconfirmar-email`. _(estado)_
- **RF16** (HU02) — SE o reenvio responder 429 `IDENTIDADE_LIMITE_REENVIO`, ENTÃO o app DEVE
  mostrar o `detail` num `Aviso`; SE responder 409 `IDENTIDADE_EMAIL_JA_CONFIRMADO`, ENTÃO
  DEVE recarregar a sessão e ir para `/`. _(indesejado)_

Login

- **RF17** (HU03) — QUANDO o usuário enviar e-mail, senha e token em `/entrar`, o app DEVE
  chamar `POST /v1/autenticacao/login`; com `AUTENTICADO`, DEVE recarregar a sessão e
  navegar para `caminhoSeguro(voltar)` (padrão `/`); com `SEGUNDO_FATOR_EXIGIDO`, DEVE ir
  para `/entrar/segundo-fator` mantendo o `voltar`. _(evento)_
- **RF18** (HU03) — SE o login responder 401 `IDENTIDADE_CREDENCIAIS_INVALIDAS`, 429
  `IDENTIDADE_LOGIN_BLOQUEADO_TEMPORARIAMENTE` (ou o 429 geral de limite), 403
  `IDENTIDADE_USUARIO_BLOQUEADO` ou 403 `IDENTIDADE_ROBO_NAO_CONFIRMADO`, ENTÃO o app DEVE
  mostrar o `detail` num `Aviso` acima do formulário, limpar a senha, focar o campo de
  senha (ou o aviso, no bloqueio) e não acionar o redirecionamento global do 401. _(indesejado)_
- **RF19** (HU03) — ONDE `GET /v1/autenticacao/opcoes` devolver `googleHabilitado: true`, o
  app DEVE mostrar "Continuar com Google" em `/entrar` e `/cadastro`, que navega a página
  inteira para `GET /v1/autenticacao/google/inicio?retorno=` com `caminhoSeguro(voltar)`;
  com `false`, enquanto carrega ou com erro, o botão NÃO DEVE existir. _(opcional)_
- **RF20** (HU03) — QUANDO `/entrar` for aberta com `?erro=` `GOOGLE_EMAIL_NAO_VERIFICADO`,
  `GOOGLE_DESATIVADO`, `GOOGLE_FALHOU` ou `USUARIO_BLOQUEADO`, o app DEVE mostrar a mensagem
  em português do mapa da funcionalidade; com outro valor, DEVE mostrar "Não foi possível
  entrar com o Google. Tente de novo."; o texto do parâmetro NUNCA DEVE ser exibido. _(evento)_
- **RF21** (HU03) — QUANDO `/entrar` ou `/cadastro` forem abertas com sessão válida, o app
  DEVE ir para `caminhoSeguro(voltar)` (padrão `/`) sem mostrar o formulário. _(evento)_

Segundo fator no login

- **RF22** (HU04) — A tela `/entrar/segundo-fator` DEVE oferecer, num `Segmentado`, "Código do
  aplicativo" (6 dígitos, teclado numérico, preenchimento automático de código único) e
  "Código de recuperação" (formato `XXXXX-XXXXX`, sem diferenciar maiúsculas). _(ubíquo)_
- **RF23** (HU04) — QUANDO o código for enviado, o app DEVE chamar
  `POST /v1/autenticacao/segundo-fator` com `codigo` ou `codigoRecuperacao`; com
  `AUTENTICADO`, DEVE recarregar a sessão e navegar para `caminhoSeguro(voltar)`. _(evento)_
- **RF24** (HU04) — SE a API responder 401 `IDENTIDADE_CODIGO_2FA_INVALIDO`, ENTÃO o app DEVE
  mostrar o `detail` no campo, limpá-lo e focá-lo; SE responder 401
  `IDENTIDADE_DESAFIO_INVALIDO`, ENTÃO DEVE mostrar o toast "A verificação expirou. Entre
  de novo." e ir para `/entrar` mantendo o `voltar`. _(indesejado)_

Senha

- **RF25** (HU05) — QUANDO o usuário enviar e-mail e token em `/esqueci-senha`, o app DEVE
  chamar `POST /v1/autenticacao/senha/esqueci` e, com `202`, trocar o formulário pela
  `mensagem` da API (a mesma para qualquer e-mail) e o link "Voltar para entrar". _(evento)_
- **RF26** (HU05) — QUANDO o usuário enviar nova senha e confirmação iguais em
  `/redefinir-senha?token=`, o app DEVE chamar `POST /v1/autenticacao/senha/redefinir`; com
  `204`, DEVE limpar o cache, ir para `/entrar` e mostrar "Senha alterada. Entre com a nova
  senha; suas outras sessões foram encerradas.". _(evento)_
- **RF27** (HU05) — SE a página for aberta sem `token` ou a API responder 400
  `IDENTIDADE_TOKEN_INVALIDO`, ENTÃO o app DEVE mostrar `EstadoVazio` "Este link de
  redefinição é inválido ou venceu." com "Pedir novo link" (`/esqueci-senha`); SE a API
  responder 400 com `erros[]` de `novaSenha`, ENTÃO DEVE mostrar a mensagem no campo. _(indesejado)_

Completar cadastro

- **RF28** (HU06) — QUANDO o usuário enviar um CPF ou CNPJ válido em `/completar-cadastro`, o
  app DEVE chamar `POST /v1/conta/completar-cadastro`, gravar a `SessaoAtual` devolvida e ir
  para `/`; SE a API responder 409 `IDENTIDADE_CADASTRO_JA_COMPLETO`, ENTÃO DEVE recarregar
  a sessão e ir para `/`; ENQUANTO o cadastro já estiver completo, abrir a tela DEVE levar a
  `/`. _(evento/indesejado/estado)_

Minha conta

- **RF29** (HU07, HU08) — A área `/conta` DEVE ter as abas "Dados" (`/conta`), "Segurança"
  (`/conta/seguranca`) e "Sessões" (`/conta/sessoes`) como links; "Dados" DEVE mostrar, da
  `SessaoAtual`, nome, e-mail com a situação de confirmação, formas de entrar (senha e/ou
  Google), perfil de plataforma (se houver) e organizações com perfil e situação, e o link
  "Redefinir senha" (ou "Criar senha" quando `temSenha` for `false`) para `/esqueci-senha`,
  sem campos editáveis. _(ubíquo)_
- **RF30** (HU07) — ENQUANTO a 2FA estiver inativa, QUANDO o usuário clicar em "Ativar
  verificação em duas etapas", o app DEVE chamar `POST /v1/conta/dois-fatores/configuracao`,
  mostrar o QR Code do `otpauthUri`, a chave em texto com `BotaoCopiar` e o campo do código;
  QUANDO o código for enviado, DEVE chamar `POST /v1/conta/dois-fatores/ativar`. _(estado/evento)_
- **RF31** (HU07) — QUANDO a API devolver `codigosRecuperacao` (ativação ou novos códigos), o
  app DEVE mostrá-los uma única vez num `Modal` com "Copiar todos", a caixa "Guardei os
  códigos em lugar seguro" que habilita "Concluir" e sem fechar por clique fora; ao
  concluir, DEVE descartar os códigos da memória e recarregar a sessão. _(evento)_
- **RF32** (HU07) — SE a ativação responder 401 `IDENTIDADE_CODIGO_2FA_INVALIDO`, ENTÃO o app
  DEVE mostrar o erro no campo; SE responder 409 `IDENTIDADE_SEGUNDO_FATOR_SEM_CONFIGURACAO`,
  ENTÃO DEVE voltar ao início da ativação; SE responder 409
  `IDENTIDADE_SEGUNDO_FATOR_JA_ATIVO` ou `IDENTIDADE_SEGUNDO_FATOR_INATIVO`, ENTÃO DEVE
  recarregar a sessão e mostrar o estado atual. _(indesejado)_
- **RF33** (HU07) — ENQUANTO a 2FA estiver ativa, o app DEVE oferecer "Gerar novos códigos de
  recuperação" (pede o código do aplicativo, `POST /v1/conta/dois-fatores/codigos-recuperacao`,
  avisa que os anteriores deixam de valer) e "Desativar" (pede o código do aplicativo ou um
  de recuperação, `POST /v1/conta/dois-fatores/desativar`, recarrega a sessão); ONDE o
  usuário for Admin de alguma organização ou tiver perfil de plataforma, o modal de
  desativação DEVE avisar quais áreas deixarão de abrir. _(estado/opcional)_
- **RF34** (HU07) — O app NÃO DEVE guardar `segredoBase32`, `otpauthUri`, códigos de
  recuperação, senhas ou tokens de e-mail em `localStorage`, `sessionStorage`, IndexedDB,
  URL criada pelo app, log de console ou cache do TanStack Query depois de a tela sair. _(ubíquo)_
- **RF35** (HU08) — A aba "Sessões" DEVE listar `GET /v1/sessoes` em `TabelaDados` com
  dispositivo (navegador e sistema derivados de `agenteUsuario`, com o texto completo no
  título), IP, criada em, último uso e expira em, marcando a atual com o selo "Esta sessão",
  da mais recente para a mais antiga pelo último uso. _(ubíquo)_
- **RF36** (HU08) — QUANDO o usuário confirmar "Encerrar" numa sessão que não é a atual, o app
  DEVE chamar `DELETE /v1/sessoes/{id}` e atualizar a lista; QUANDO confirmar "Encerrar
  todas as outras", DEVE chamar `POST /v1/sessoes/encerrar-outras`; a linha da sessão atual
  NÃO DEVE ter "Encerrar"; SE a API responder 404 `IDENTIDADE_SESSAO_NAO_ENCONTRADA`, ENTÃO
  DEVE atualizar a lista e mostrar "Essa sessão já tinha sido encerrada.". _(evento/indesejado)_

Convites

- **RF37** (HU09) — QUANDO `/convites/aceitar?token=` for aberta, o app DEVE chamar
  `POST /v1/convites/consultar` e mostrar nome da organização, perfil (rótulo em português),
  e-mail convidado e validade, e consultar a sessão sem redirecionar no 401. _(evento)_
- **RF38** (HU09) — ENQUANTO houver sessão com o mesmo e-mail do convite (comparação sem
  diferenciar maiúsculas), o app DEVE mostrar "Aceitar convite", que chama
  `POST /v1/convites/aceitar`, grava a `SessaoAtual`, invalida as demais consultas, mostra
  "Agora você faz parte de" seguido do nome da organização e navega para `/`. _(estado)_
- **RF39** (HU09) — ENQUANTO não houver sessão, o app DEVE mostrar "Entrar para aceitar"
  (para `/entrar` com `voltar` igual à página do convite) quando `contaExistente` for
  `true`, ou "Criar conta" (para `/cadastro?convite=`) quando for `false`. _(estado)_
- **RF40** (HU09) — SE houver sessão com e-mail diferente do convite ou o aceite responder 403
  `ORGANIZACAO_CONVITE_EMAIL_DIVERGENTE`, ENTÃO o app DEVE mostrar `Aviso` com os dois
  e-mails e "Sair e entrar com outra conta" (sai e vai para `/entrar` com `voltar` igual à
  página do convite); SE a consulta ou o aceite responder 400 `ORGANIZACAO_CONVITE_INVALIDO`,
  ENTÃO DEVE mostrar `EstadoVazio` "Este convite é inválido ou venceu. Peça um novo ao Admin
  da organização."; SE o aceite responder 409 `ORGANIZACAO_CONVITE_JA_MEMBRO`, ENTÃO DEVE
  mostrar "Você já faz parte desta organização." e o link para `/`. _(indesejado)_

Verificação em duas etapas obrigatória

- **RF41** (HU10) — ENQUANTO `organizacaoAtiva.exigeSegundoFator` for `true`, a guarda
  `exigirSegundoFator` DEVE levar toda rota `/organizacao/*` para
  `/conta/seguranca?obrigatoria=1&voltar=` com o caminho pedido; ENQUANTO o usuário tiver
  `perfilPlataforma` e `doisFatoresAtivo` for `false`, DEVE fazer o mesmo com `/plataforma/*`. _(estado)_
- **RF42** (HU10) — QUANDO `/conta/seguranca` for aberta com `obrigatoria=1`, o app DEVE
  mostrar `Aviso` "Para acessar esta área, ative a verificação em duas etapas." e, ao
  concluir a ativação (RF31), navegar para `caminhoSeguro(voltar)`. _(evento)_
- **RF43** (HU10) — ENQUANTO `organizacaoAtiva.exigeSegundoFator` for `true`, o layout
  principal DEVE mostrar o `Aviso` "Ative a verificação em duas etapas para gerenciar
  equipe, Meta e integrações." com o link "Ativar agora" e o botão "Agora não", que o
  esconde até a página ser recarregada. _(estado)_
- **RF44** (HU10) — SE qualquer chamada responder 403 `ACESSO_SEGUNDO_FATOR_OBRIGATORIO` ou
  `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO`, ENTÃO o tratamento global DEVE recarregar a sessão
  e mostrar toast com o `detail` e a ação "Ativar verificação em duas etapas" para
  `/conta/seguranca?obrigatoria=1&voltar=` com o caminho atual, sem encerrar a sessão. _(indesejado)_

## Requisitos Não-Funcionais

- **RNF01** (acessibilidade, RNF-14) — `/entrar`, `/entrar/segundo-fator`, `/cadastro`,
  `/esqueci-senha`, `/redefinir-senha` e `/conta/seguranca` DEVEM ter zero violações do
  `@axe-core/playwright` 4.14.1 nas regras `wcag2a`, `wcag2aa`, `wcag21aa` e `wcag22aa`;
  todo campo com rótulo visível e `autocomplete` (`name`, `email`, `current-password`,
  `new-password`, `one-time-code`) (1.3.5); colar permitido em senha e códigos (3.3.8);
  erro em texto ligado ao campo por `aria-describedby` e foco no primeiro campo com erro
  (3.3.1, 3.3.3); alvos de clique de no mínimo 24×24 px (2.5.8); fluxo completo só com
  teclado; o contêiner do Turnstile com rótulo "Verificação de segurança".
- **RNF02** (segurança) — Nenhuma senha, token de e-mail, segredo TOTP ou código de
  recuperação aparece em armazenamento do navegador, log ou URL criada pelo app (verificado
  por teste que lê `localStorage`, `sessionStorage` e o console depois dos fluxos de
  cadastro, login e ativação); `voltar` e `retorno` passam sempre por `caminhoSeguro`; a CSP
  acrescenta só `https://challenges.cloudflare.com` em `script-src` e `frame-src`.
- **RNF03** (desempenho) — O script do Turnstile é pedido só em `/entrar`, `/cadastro` e
  `/esqueci-senha` (nenhuma requisição a `challenges.cloudflare.com` nas outras rotas, medido
  no e2e) e uma única vez por carregamento de página; a biblioteca `uqr` fica só no pedaço
  de código carregado por `/conta/seguranca` (conferido no relatório do `vite build`).
- **RNF04** (limites, RNF-06) — O app NUNCA repete sozinho uma chamada de autenticação
  (mutações com `retry: 0`) e consulta `GET /v1/autenticacao/opcoes` no máximo uma vez a cada
  5 min por aba; cada envio usa um token Turnstile novo.
- **RNF05** (tempo real) — QUANDO o SSE entregar `sessao.encerrada`, a tela reage em ≤ 2 s
  (RNF-03 do PRD), medido em Vitest com fonte de eventos falsa e relógio controlado.
- **RNF06** (qualidade) — `pnpm check` passa e as metas de cobertura da 001 (80 % em linhas,
  funções, ramos e instruções) continuam valendo; `pnpm test:e2e:integrado` passa com a API
  local em modo simulado.

## Design técnico

Segue as skills `arquitetura` (pastas `funcionalidades/acesso` e `funcionalidades/conta`,
rotas `lazy`), `consumo-api` (hooks gerados, mutator `clienteHttp`, `meta.erroTratadoNaTela`),
`formularios-erros` (React Hook Form + esquema Zod gerado, `erros[]` nos campos) e
`seguranca` (cookie HttpOnly, `caminhoSeguro`, Turnstile, nada em armazenamento).

### Rotas do app

| Caminho | Título | Layout | Acesso | Componentes (`src/compartilhado/ui`) |
|---|---|---|---|---|
| `/entrar` | Entrar | acesso | público (com sessão → `voltar`) | `Cartao`, `CampoFormulario`, `Entrada`, `EntradaSenha`, `Botao`, `Aviso` |
| `/entrar/segundo-fator` | Verificação em duas etapas | acesso | público (desafio em cookie) | `Cartao`, `Segmentado`, `CampoFormulario`, `Entrada`, `Botao`, `Aviso` |
| `/cadastro` | Criar conta | acesso | público (com sessão → `voltar`) | `Cartao`, `CampoFormulario`, `Entrada`, `EntradaSenha`, `EntradaDocumento`, `Botao`, `Aviso`, `Esqueleto` |
| `/confirmar-email` | Confirme seu e-mail | acesso | com `?token=` público; sem token exige sessão | `Cartao`, `EstadoVazio`, `Botao`, `Aviso`, `Carregando` |
| `/esqueci-senha` | Esqueci minha senha | acesso | público | `Cartao`, `CampoFormulario`, `Entrada`, `Botao`, `Aviso` |
| `/redefinir-senha` | Redefinir senha | acesso | público (`?token=`) | `Cartao`, `CampoFormulario`, `EntradaSenha`, `Botao`, `EstadoVazio` |
| `/completar-cadastro` | Complete seu cadastro | acesso | sessão | `Cartao`, `CampoFormulario`, `EntradaDocumento`, `Botao`, `Aviso` |
| `/convites/aceitar` | Convite | acesso | público (`?token=`) | `Cartao`, `ListaChaveValor`, `SeloStatus`, `Botao`, `Aviso`, `EstadoVazio`, `Esqueleto` |
| `/conta` | Minha conta | principal | todos os perfis | `CabecalhoPagina`, `Abas`, `Cartao`, `ListaChaveValor`, `SeloStatus`, `Avatar` |
| `/conta/seguranca` | Segurança | principal | todos os perfis | `CabecalhoPagina`, `Abas`, `Cartao`, `Aviso`, `Botao`, `QrCode` (novo), `CaixaCodigo`, `BotaoCopiar`, `CampoFormulario`, `Entrada`, `Segmentado`, `Modal`, `Escolha` |
| `/conta/sessoes` | Sessões | principal | todos os perfis | `CabecalhoPagina`, `Abas`, `TabelaDados`, `SeloStatus`, `ConfirmacaoAcao`, `Botao`, `Esqueleto`, `EstadoVazio` |

`/dois-fatores` sai (ADR-001). As rotas `/organizacao/*` e `/plataforma/*` (ainda "Em
construção") recebem a guarda `exigirSegundoFator` depois de `exigirPermissao`. O layout
principal ganha o aviso de 2FA (`Aviso`, RF43) e o toast global ganha a ação de 2FA (RF44).

### Rotas consumidas (API)

| Rota | Permissão / proteção na API | Uso |
|---|---|---|
| `GET /v1/autenticacao/opcoes` | pública | botão do Google |
| `POST /v1/autenticacao/cadastro` | pública, limite por IP, Turnstile `cadastro` | `/cadastro` |
| `POST /v1/autenticacao/login` | pública, limite por IP e por conta, Turnstile `login` | `/entrar` |
| `POST /v1/autenticacao/segundo-fator` | pública + cookie de desafio | `/entrar/segundo-fator` |
| `POST /v1/autenticacao/sair` | sessão | menu do usuário, convite com e-mail divergente, "Sair" na confirmação |
| `POST /v1/autenticacao/email/confirmar` | pública | `/confirmar-email?token=` |
| `POST /v1/autenticacao/email/reenviar-confirmacao` | sessão, 3 por hora | `/confirmar-email` |
| `POST /v1/autenticacao/senha/esqueci` | pública, limite por IP, Turnstile | `/esqueci-senha` |
| `POST /v1/autenticacao/senha/redefinir` | pública, limite por IP | `/redefinir-senha` |
| `GET /v1/autenticacao/google/inicio?retorno=` | pública (navegação de página, não `fetch`) | botão do Google |
| `GET /v1/sessao` | sessão | guardas, cabeçalho, conta, convite |
| `GET /v1/sessoes` | sessão | `/conta/sessoes` |
| `DELETE /v1/sessoes/{id}` | sessão | encerrar uma sessão |
| `POST /v1/sessoes/encerrar-outras` | sessão | encerrar as outras |
| `PUT /v1/sessao/organizacao-ativa` | sessão | seletor de organização (001) |
| `POST /v1/conta/completar-cadastro` | sessão | `/completar-cadastro` |
| `POST /v1/conta/dois-fatores/configuracao` | sessão | ativação da 2FA |
| `POST /v1/conta/dois-fatores/ativar` | sessão | ativação da 2FA |
| `POST /v1/conta/dois-fatores/desativar` | sessão | desativação |
| `POST /v1/conta/dois-fatores/codigos-recuperacao` | sessão | novos códigos |
| `POST /v1/convites/consultar` | pública, limite de autenticação | convite e cadastro com convite |
| `POST /v1/convites/aceitar` | sessão | aceite com conta |
| `GET /v1/carteira` | `carteira:ler-saldo` | saldo do cabeçalho (migração) |
| `GET /v1/notificacoes`, `POST /v1/notificacoes/{id}/lida`, `POST /v1/notificacoes/marcar-todas-lidas` | sessão | sino (migração) |
| `GET /v1/eventos` (SSE) | `organizacao:ler` | evento `sessao.encerrada` |

### Telas, pastas e componentes

```
src/funcionalidades/acesso/
  rotas.tsx                      rotas públicas e com sessão (atualizadas)
  paginas/                       entrar, segundo-fator, cadastro, confirmar-email,
                                 esqueci-senha, redefinir-senha, completar-cadastro,
                                 aceitar-convite
  componentes/turnstile.tsx      desafio com renderização explícita (ADR-002)
  componentes/botao-google.tsx   aparece só com googleHabilitado (ADR-004)
  dominio/erros-google.ts        mapa código → mensagem do RF20
  turnstile/carregar-script.ts   carrega o script uma vez por página (promessa única)
src/funcionalidades/conta/
  rotas.tsx                      /conta, /conta/seguranca, /conta/sessoes
  paginas/                       dados, seguranca, sessoes
  componentes/ativacao-dois-fatores.tsx, codigos-recuperacao.tsx,
              desativacao-dois-fatores.tsx
  dominio/descrever-agente.ts    "Chrome no macOS" a partir de agenteUsuario (RF35)
src/compartilhado/ui/qr-code.tsx novo (ADR-005)
src/app/guardas/guardas.ts       exigirSegundoFator, redirecionarSeAutenticado
```

- Formulários: React Hook Form com o esquema Zod gerado do corpo da rota, estendido com
  `.refine` só para o que a API valida mas o esquema não expressa (dígitos do documento com
  `documentoValido`, senha diferente do e-mail, confirmação igual à nova senha).
- Entradas: `EntradaSenha` (mostrar/ocultar) em todas as senhas; `EntradaDocumento` no
  cadastro e no completar cadastro; `Entrada` com `inputMode="numeric"` e
  `autocomplete="one-time-code"` para o código TOTP.
- O 401 das telas de acesso é tratado na tela (`meta.erroTratadoNaTela`) e a rota está na
  lista de telas de acesso, então o tratamento global não redireciona.
- `redirecionarSeAutenticado` (RF21): consulta a sessão; 401 deixa a tela abrir; 200 leva a
  `caminhoSeguro(voltar)`.
- `/confirmar-email` passa a ficar entre as rotas públicas; sem `token`, um middleware aplica
  `exigirSessao` (ADR-008). A chamada de confirmação usa uma referência que impede o segundo
  disparo do modo estrito.
- Depois de login, segundo fator, cadastro e aceite de convite, a sessão é gravada ou
  invalidada e as guardas da 001 decidem o destino (`/confirmar-email`,
  `/completar-cadastro`, `/plataforma` para quem é só da plataforma).

### Migração do contrato provisório (ADR-010)

1. `pnpm api:gerar` com o `openapi.json` da API que já tenha as rotas das specs 002 e 003 da
   API (o script `verificar-openapi.mjs` da 001 falha se o arquivo não existir).
2. Trocar os imports de `contrato-provisorio.ts` por tipos e hooks gerados em:
   `app/guardas/guardas.ts`, `app/layout/menu-usuario.tsx` (sair), seletor de organização,
   cabeçalho (saldo), `app/layout/notificacoes.tsx` (lista, marcar lida e todas),
   `app/tempo-real/use-eventos-tempo-real.ts` (caminho das notificações),
   `compartilhado/dominio/perfis.ts` e `permissoes.ts` (enums gerados em maiúsculas),
   `compartilhado/hooks/use-sessao.ts`, `e2e/fixtures.ts`.
3. Apagar `contrato-provisorio.ts` e `contrato-provisorio.spec.ts`; ajustar os testes da 001
   (critério RF15 da 001 passa a esperar `POST /v1/autenticacao/sair`).
4. Os handlers MSW e fábricas faker gerados substituem os dados escritos à mão nos testes.

### Turnstile (ADR-002, ADR-003)

- Script `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`, carregado
  direto da Cloudflare por `carregar-script.ts` (promessa única; tempo limite de 10 s).
- O componente chama `turnstile.render` com `sitekey` de `configuracao.chaveSiteTurnstile`,
  `action`, `callback` (guarda o token no formulário), `expired-callback` e
  `error-callback` (limpam o token), e `turnstile.remove` na limpeza do efeito; expõe
  `reiniciar()` (usa `turnstile.reset`) para RF07.
- `configuracao.ts` lê `VITE_TURNSTILE_CHAVE_SITE` (obrigatória, validada com Zod como
  `VITE_API_URL`); `.env.example` traz a chave de teste oficial que sempre passa.
- CSP em `docker/default.conf.template` (os dois `location`): `script-src 'self'
  https://challenges.cloudflare.com` e `frame-src https://challenges.cloudflare.com`.

### QR Code (ADR-005)

`QrCode` recebe `valor` e `rotulo`; gera a matriz com `uqr` e desenha um `svg` com elementos
React (sem `dangerouslySetInnerHTML`), `role="img"` e `aria-label` igual ao rótulo; cores dos
tokens do tema com fundo claro fixo para leitura por câmera. Entra no catálogo `_componentes`.

### Tempo real (ADR-011)

`TIPOS_EVENTO` ganha `sessao.encerrada`. Esse evento não entra em `RECURSOS_POR_EVENTO`
(que só invalida recursos): `ligarEventosAoCache` recebe um tratador próprio que lê o
`motivo` do corpo e executa o RF04. O fluxo é fechado pela API em seguida; a reconexão da
001 volta a abrir com a nova organização ou falha com 401, que leva à entrada.

### Contratos (API / dados)

Login com segundo fator:

```
POST /v1/autenticacao/login
{ "email": "maria@exemplo.com.br", "senha": "...", "tokenTurnstile": "..." }
→ 200 { "resultado": "SEGUNDO_FATOR_EXIGIDO" }   (cookie de desafio HttpOnly)

POST /v1/autenticacao/segundo-fator
{ "codigoRecuperacao": "ABCDE-FGHIJ" }
→ 200 { "resultado": "AUTENTICADO" }             (cookie wabazsms_sessao)
```

Ativação da 2FA:

```
POST /v1/conta/dois-fatores/configuracao → 200 { "segredoBase32": "...", "otpauthUri": "otpauth://totp/WabazSMS:..." }
POST /v1/conta/dois-fatores/ativar { "codigo": "123456" } → 200 { "codigosRecuperacao": ["ABCDE-FGHIJ", "... 10 itens"] }
```

Convite:

```
POST /v1/convites/consultar { "token": "43 caracteres base64url" }
→ 200 { "organizacaoNome": "Loja Exemplo", "perfil": "OPERADOR", "email": "ana@exemplo.com.br",
        "expiraEm": "2026-12-10T03:00:00.000Z", "contaExistente": false }
```

`SessaoAtual` (002 + 003 da API): `usuario { id, nome, email, emailConfirmado,
cadastroCompleto, doisFatoresAtivo, perfilPlataforma, temSenha, googleVinculado,
permissoesPlataforma }`, `organizacoes [{ id, nome, perfil, status }]`,
`organizacaoAtiva { id, nome, perfil, permissoes, exigeSegundoFator }`,
`sessao { id, expiraEm }`. `SessaoResumo`: `{ id, criadaEm, ultimoUsoEm, expiraEm, ip,
agenteUsuario, atual }`.

Validação espelhada da API: `nome` 2 a 120; `email` até 254; `senha`/`novaSenha` 12 a 128 e
diferente do e-mail; `documento` 11 a 18 caracteres; `codigo` 6 dígitos;
`codigoRecuperacao` `XXXXX-XXXXX`; `token` 43 caracteres base64url.

Mapa do RF20 (`dominio/erros-google.ts`):

| `erro` | Mensagem |
|---|---|
| `GOOGLE_EMAIL_NAO_VERIFICADO` | "Seu e-mail no Google não está verificado. Verifique-o no Google ou entre com e-mail e senha." |
| `GOOGLE_DESATIVADO` | "O login com Google está indisponível no momento. Entre com e-mail e senha." |
| `GOOGLE_FALHOU` | "Não foi possível entrar com o Google. Tente de novo." |
| `USUARIO_BLOQUEADO` | "Sua conta está bloqueada. Fale com o suporte." |

### Integrações externas

- **Cloudflare Turnstile** — widget no navegador; local e testes usam a chave de site de teste
  oficial que sempre passa (`1x00000000000000000000AA`) e, na API, a secret de teste; nos
  testes automatizados o script é substituído por um stub (nenhuma requisição à
  Cloudflare). Produção: chave de site do painel da Cloudflare em `VITE_TURNSTILE_CHAVE_SITE`
  (pública; a secret fica só na API).
- **Google** — o app só navega para a rota da API; nenhum segredo, escopo ou SDK do Google no
  app. Local: `googleHabilitado: false`, o botão não aparece.
- **Mailpit** — só nos testes integrados (`http://localhost:8125/api/v1/`), para ler os links
  de confirmação e de redefinição.

### Testes de ponta a ponta integrados (ADR-012)

Infraestrutura criada aqui e usada pelas specs 003 a 008:

- `playwright.integrado.config.ts` e script `test:e2e:integrado`: `webServer` faz o build com
  `VITE_API_URL=http://localhost:3333` e `VITE_TURNSTILE_CHAVE_SITE=1x00000000000000000000AA`
  em `dist-e2e-integrado/` (no `.gitignore`) e sobe `vite preview` na porta 5180 com
  `strictPort` (o `Origin` precisa ser o `APP_URL` local da API); `workers: 1`;
  `globalSetup` confere `GET http://localhost:3333/v1/saude` e falha com "Suba a API local
  (compose, migrações, pnpm seed:local, modo simulado) antes do e2e integrado.".
- `e2e/apoio/turnstile.ts`: `page.route` em
  `https://challenges.cloudflare.com/turnstile/v0/api.js*` devolvendo um `window.turnstile`
  falso que chama o `callback` com o token fictício oficial `XXXX.DUMMY.TOKEN.XXXX`; usado
  também pelas fixtures da 001, para nenhum teste tocar a Cloudflare.
- `e2e/integrado/apoio/mailpit.ts`: busca a última mensagem para um destinatário e extrai o
  link de `confirmar-email` ou `redefinir-senha`, com espera de até 10 s.
- `e2e/integrado/apoio/conta.ts`: `criarContaDeTeste()` cadastra pela API um e-mail único
  `e2e-` + UUID + `@wabazsms.test`, senha aleatória de 20 caracteres e CPF válido gerado,
  confirma pelo link do Mailpit e devolve o contexto autenticado (o cookie do `201`, sem
  novo login, para economizar o limite de 10 por minuto por IP).
- `e2e/integrado/apoio/totp.ts`: calcula o TOTP (SHA-1, 30 s, 6 dígitos) com `node:crypto` a
  partir do segredo mostrado na tela.
- Fluxos: `acesso/cadastro.spec.ts` (cadastro pela tela, link do Mailpit, `/` liberado),
  `acesso/login.spec.ts` (login, credencial errada, `voltar`), `acesso/dois-fatores.spec.ts`
  (ativa pela tela com TOTP, guarda os códigos, sai, entra com código de recuperação),
  `acesso/senha.spec.ts` (esqueci, link do Mailpit, nova senha, login),
  `acesso/google-ausente.spec.ts` (sem botão do Google), `acesso/acessibilidade.spec.ts`
  (axe nas seis telas do RNF01).

## Dependências

- Spec 001 do app (casca, guardas, catálogo, SSE, `caminhoSeguro`, `documentoValido`,
  `useChaveIdempotencia`, tratamento global de erro).
- Specs 002 e 003 da API implementadas e publicadas no `openapi.json` (rotas desta spec,
  `SessaoAtual` com permissões, convites, notificações, SSE); spec 004 da API para
  `GET /v1/carteira`; spec 010 da API para o código `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO`.
- API local em modo simulado para o e2e integrado (Mailpit, Turnstile de teste, Google
  desativado).
- Bibliotecas novas: `uqr` 0.1.3 (dependência, sem dependências próprias) e
  `@axe-core/playwright` 4.14.1 (desenvolvimento).

## Decisões técnicas (ADRs)

### ADR-001 — Segundo fator em `/entrar/segundo-fator` (atende: RF05, RF22 a RF24)
- **Contexto:** a 001 reservou `/dois-fatores`; a API redireciona o login com Google que
  exige 2FA para `APP_URL/entrar/segundo-fator`.
- **Decisão:** a tela fica em `/entrar/segundo-fator`; `/dois-fatores` sai. O `voltar` é
  mantido no login por senha; no retorno do Google ele não vem e o destino é `/`.
- **Motivo:** um caminho só para os dois logins. Descartado: manter `/dois-fatores` com
  redirecionamento (rota sem uso) ou pedir à API outro destino (mudaria spec já escrita).
- **Consequências:** depois do Google com 2FA, o usuário cai em `/` e não na página que pediu.

### ADR-002 — Turnstile em componente da funcionalidade, renderização explícita (atende: RF06 a RF08)
- **Contexto:** SPA com React em modo estrito; o guia recomenda renderização explícita e
  `turnstile.remove` na limpeza. O guia chama a variável de `VITE_TURNSTILE_SITE_KEY`; as
  skills `seguranca` e `tecnologias/vite` do app a chamam de `VITE_TURNSTILE_CHAVE_SITE`.
- **Decisão:** componente em `funcionalidades/acesso/componentes/turnstile.tsx`, carregador
  de script próprio e a variável `VITE_TURNSTILE_CHAVE_SITE`.
- **Motivo:** só a funcionalidade de acesso usa o desafio; o nome segue a constituição do app
  (português). Descartado: biblioteca de terceiros para React (dependência a mais para um
  widget pequeno) e o nome do guia (diverge das skills).
- **Consequências:** o guia fica com nome diferente; registrar no PRD técnico ao concluir.

### ADR-003 — "Esqueci a senha" usa a ação `login` do Turnstile (atende: RF06, RF25)
- **Contexto:** a API exige Turnstile em `POST /v1/autenticacao/senha/esqueci`, mas só
  define as ações `cadastro` e `login`.
- **Decisão:** o widget de `/esqueci-senha` envia `action: login`.
- **Motivo:** é a ação já aceita pela API e o fluxo pertence à entrada. Descartado: ação
  `senha` (a API recusaria com `IDENTIDADE_ROBO_NAO_CONFIRMADO` se conferir a ação).
- **Consequências:** se a API passar a esperar outra ação, muda uma constante.

### ADR-004 — Google por navegação de página inteira e botão condicional (atende: RF19, RF20)
- **Contexto:** o OIDC com PKCE é todo da API; a rota de início responde `302`.
- **Decisão:** o botão faz `window.location.assign` para a rota da API com `retorno`
  saneado, e só aparece com `googleHabilitado: true`.
- **Motivo:** `fetch` não segue o consentimento do Google; nada de segredo no navegador.
  Descartado: pop-up (bloqueadores, mais código) e botão sempre visível (erro garantido com
  o Google desligado).
- **Consequências:** o estado da tela se perde na ida ao Google (aceitável num login).

### ADR-005 — QR Code gerado no navegador com `uqr` (atende: RF30)
- **Contexto:** a API devolve só `otpauthUri` e `segredoBase32`, sem imagem.
- **Decisão:** componente `QrCode` em `compartilhado/ui`, com `uqr` 0.1.3 (sem dependências)
  e SVG montado por elementos React.
- **Motivo:** o segredo não sai do navegador para outro serviço. Descartado: pacote `qrcode`
  (maior, com dependências), serviço externo de QR (vazaria o segredo), só a chave em texto
  (pior para o usuário).
- **Consequências:** dependência nova pequena, carregada só em `/conta/seguranca`.

### ADR-006 — "Minha conta" só de leitura; senha muda por redefinição (atende: RF29)
- **Contexto:** o protótipo tem edição de perfil, alterar senha com a senha atual,
  preferências e notificações; a API não tem rota para nada disso.
- **Decisão:** "Dados" mostra o que a `SessaoAtual` traz, sem edição; "Redefinir senha" (ou
  "Criar senha", para quem só usa Google) leva a `/esqueci-senha`, sem pôr o e-mail na URL.
- **Motivo:** não inventar rota. Descartado: telas desabilitadas do protótipo (promessa sem
  entrega) e e-mail pré-preenchido pela URL (dado pessoal em URL).
- **Consequências:** lacuna registrada; quando a API tiver as rotas, nova spec acrescenta.

### ADR-007 — Guarda `exigirSegundoFator` e orientação em `/conta/seguranca` (atende: RF41 a RF44)
- **Contexto:** RF-AUT-09; a API exige sessão que passou pelo segundo fator, mas a
  `SessaoAtual` não traz `segundoFatorVerificado`. Traz `organizacaoAtiva.exigeSegundoFator`
  e `usuario.doisFatoresAtivo`.
- **Decisão:** organização usa `exigeSegundoFator`; plataforma usa `perfilPlataforma` com
  `doisFatoresAtivo: false`. Os dois levam a `/conta/seguranca?obrigatoria=1&voltar=`. O 403
  de 2FA, venha de onde vier, vira toast com atalho (RF44).
- **Motivo:** a ativação cria sessão nova já verificada e o login com 2FA sempre passa pelo
  desafio, então `doisFatoresAtivo` basta na prática; o 403 cobre o resto. Descartado: tela
  de bloqueio própria (duplicaria a de segurança) e checar só pelo 403 (o usuário veria a
  página quebrar antes).
- **Consequências:** caso raro de sessão antiga sem verificação aparece como toast de 403.

### ADR-008 — `/confirmar-email` com dois modos (atende: RF13 a RF16)
- **Contexto:** o link do e-mail é `APP_URL/confirmar-email?token=` e pode abrir em outro
  navegador, sem sessão; a guarda da 001 manda para a mesma rota quem não confirmou.
- **Decisão:** rota pública; com token, confirma; sem token, exige sessão e oferece reenvio.
- **Motivo:** um endereço só, igual ao da API. Descartado: rota separada para o link
  (mudaria o e-mail da API).
- **Consequências:** a página tem dois estados testados separadamente.

### ADR-009 — Convite em página pública com três caminhos (atende: RF12, RF37 a RF40)
- **Contexto:** o convite pode chegar a quem tem conta, a quem não tem e a quem está logado
  com outro e-mail; a API aceita convite no cadastro (`tokenConvite`).
- **Decisão:** `/convites/aceitar` consulta o convite e a sessão e mostra uma ação: aceitar,
  entrar, criar conta ou trocar de conta. O cadastro com convite trava o e-mail.
- **Motivo:** cobre os casos da API sem rota nova. Descartado: aceitar automaticamente ao
  abrir (ação sem clique) e exigir login antes de ver o convite (pior para quem não tem conta).
- **Consequências:** o token do convite passa pelo `voltar` da entrada (caminho interno).

### ADR-010 — Migração do contrato provisório nesta spec (atende: RF01 a RF03)
- **Contexto:** a 001 usou tipos à mão; a constituição proíbe chamada HTTP e tipo à mão.
- **Decisão:** a 002 gera o cliente, migra a casca e apaga o provisório antes das telas.
- **Motivo:** é a primeira spec com OpenAPI real e a base das seguintes. Descartado: cada
  spec migrar o seu pedaço (contrato duplo por semanas).
- **Consequências:** o plano começa pela migração; as specs 003 a 008 dependem da 002.

### ADR-011 — `sessao.encerrada` com tratamento por motivo (atende: RF04, RNF05)
- **Contexto:** o mapa da 001 só invalida recursos; este evento pede navegação.
- **Decisão:** tratador próprio no mesmo fluxo SSE, por motivo (RF04).
- **Motivo:** uma conexão por layout (skill `consumo-api`). Descartado: tratar só como
  invalidação de `/v1/sessao` (o usuário ficaria sem explicação).
- **Consequências:** usuários só da plataforma não têm SSE (`organizacao:ler`); para eles,
  a próxima chamada com 401 leva à entrada.

### ADR-012 — Playwright integrado contra a API local simulada (atende: RNF01, RNF06)
- **Contexto:** o briefing pede e2e dos fluxos críticos contra a API real local; e-mails,
  Turnstile e Google não podem sair da máquina.
- **Decisão:** segundo modo do Playwright (seção "Testes de ponta a ponta integrados"),
  com stub do Turnstile, Mailpit e contas criadas pelo próprio teste.
- **Motivo:** prova o contrato de ponta a ponta sem serviço pago nem credencial do seed.
  Descartado: só `context.route` (não testa a API) e usar o usuário do seed (credencial
  compartilhada, estado sujo).
- **Consequências:** precisa da API no ar; o limite de 10 por minuto por IP nas rotas de
  autenticação pode estourar: o apoio reusa o cookie do cadastro e a API local pode subir
  `LIMITE_AUTENTICACAO_POR_MINUTO` para o e2e (configuração local da API, documentada no
  README do app).

### ADR-013 — `@axe-core/playwright` para medir WCAG (atende: RNF01)
- **Contexto:** RNF-14 pede WCAG 2.2 AA em login, compra e recarga.
- **Decisão:** devDependency `@axe-core/playwright` 4.14.1, usada nos e2e integrados.
- **Motivo:** mede de forma repetível. Descartado: só revisão manual (não verificável).
- **Consequências:** o axe não cobre tudo; teclado e foco têm testes próprios.

### ADR-014 — Códigos de recuperação exibidos uma vez, sem arquivo (atende: RF31, RF34)
- **Contexto:** os dez códigos só existem na resposta da API.
- **Decisão:** `Modal` com "Copiar todos" e confirmação "Guardei os códigos", sem baixar
  arquivo; depois os códigos somem da memória.
- **Motivo:** menos superfície (arquivo esquecido na pasta de downloads). Descartado:
  download `.txt` e impressão.
- **Consequências:** quem perder os códigos gera novos com o código do aplicativo.

## Riscos e trade-offs

- Turnstile bloqueado por extensão ou rede → RF08 com mensagem e "Tentar de novo"; a API
  falha fechada.
- Limite de 10 por minuto por IP nos e2e → apoio reusa sessão do cadastro; `workers: 1`;
  ADR-012.
- TOTP reusado na mesma janela é recusado pela API → o e2e de 2FA entra com código de
  recuperação; a ativação usa o TOTP da janela atual.
- `exigeSegundoFator` mudar sem evento → `organizacao.atualizada` (005) e o 403 (RF44)
  recarregam a sessão.
- Migração do provisório quebra testes da 001 → passo 1 do plano, com `pnpm check` antes das telas.

### Lacunas do contrato da API

1. Sem rota para alterar senha com a senha atual, editar nome, e-mail, foto, telefone,
   preferências ou notificações (o protótipo tem) → ADR-006.
2. Ação do Turnstile para "esqueci a senha" não definida (só `cadastro` e `login`) → ADR-003.
3. `SessaoAtual` não expõe se a sessão passou pelo segundo fator → ADR-007.
4. O retorno do Google para `/entrar/segundo-fator` não preserva o `retorno` → ADR-001.
5. `GET /v1/eventos` exige `organizacao:ler`: usuários só da plataforma não recebem
   `sessao.encerrada` → ADR-011.
6. Sem rota para corrigir o e-mail de uma conta não confirmada (só reenvio) → fora do escopo.
7. Dois códigos para o mesmo 403 de 2FA (`ACESSO_SEGUNDO_FATOR_OBRIGATORIO` na 003 e
   `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO` na 010) → o app trata os dois (RF44).
8. Os 429 não documentam `Retry-After` → o app mostra só o `detail` (RF16, RF18).
9. A API não devolve imagem do QR Code (só `otpauthUri`) → ADR-005 (aceitável).

## Critérios de aceitação

Contrato e casca
- [ ] (RF01) `src/compartilhado/api/contrato-provisorio.ts` NÃO DEVE existir e nenhum arquivo
  de `src/` ou `e2e/` DEVE importá-lo; `pnpm typecheck` passa. _(checagem de arquivo + typecheck)_
- [ ] (RF02) QUANDO "Sair" for confirmado, o app DEVE chamar `POST /v1/autenticacao/sair` e
  ir para `/entrar`; o saldo do cabeçalho DEVE vir de `GET /v1/carteira`; "Marcar todas como
  lidas" DEVE chamar `POST /v1/notificacoes/marcar-todas-lidas`. _(Vitest + MSW)_
- [ ] (RF02) QUANDO a organização for trocada, a resposta `200 SessaoAtual` DEVE ir para o
  cache da sessão sem nova chamada a `GET /v1/sessao`. _(Vitest)_
- [ ] (RF03) Com sessão `perfil: "FINANCEIRO"`, o menu DEVE mostrar Carteira e NÃO DEVE mostrar
  Comprar número. _(Vitest)_
- [ ] (RF04, RNF05) QUANDO o SSE falso entregar `sessao.encerrada` com `SESSAO`, o app DEVE
  estar em `/entrar` em ≤ 2 s; com `ORGANIZACAO_TROCADA`, DEVE invalidar todas as consultas
  e mostrar o toast. _(Vitest, relógio controlado)_
- [ ] (RF05) `/dois-fatores` DEVE responder com a página não encontrada; um 401 em
  `/esqueci-senha` NÃO DEVE levar a `/entrar`. _(Vitest, roteador)_

Turnstile
- [ ] (RF06, RNF03) Em `/entrar`, o botão "Entrar" DEVE estar desabilitado até o stub do
  Turnstile entregar o token; em `/conta` NÃO DEVE haver pedido do script. _(Vitest + e2e)_
- [ ] (RF07) QUANDO o login responder 401, `reset` do widget DEVE ser chamado e o botão
  voltar a ficar desabilitado até novo token. _(Vitest com `window.turnstile` falso)_
- [ ] (RF08) SE o script não carregar em 10 s, ENTÃO o `Aviso` com "Tentar de novo" DEVE
  aparecer. _(Vitest, relógio controlado)_

Cadastro
- [ ] (RF09) CPF com dígito errado DEVE mostrar erro no campo sem chamar a API; senha igual
  ao e-mail DEVE mostrar erro na senha. _(Vitest)_
- [ ] (RF10) QUANDO o cadastro responder 201 com `emailConfirmado: false`, o app DEVE ir para
  `/confirmar-email`. _(Vitest + e2e integrado `cadastro.spec.ts`)_
- [ ] (RF11) SE a API responder 409 `IDENTIDADE_EMAIL_JA_CADASTRADO`, ENTÃO o campo e-mail DEVE
  mostrar o erro com os links "Entrar" e "Esqueci minha senha". _(Vitest)_
- [ ] (RF12) Com `?convite=` válido, o e-mail DEVE vir preenchido e só leitura e o corpo do
  cadastro DEVE conter `tokenConvite`; com convite inválido, o `Aviso` DEVE aparecer e o
  e-mail ficar editável. _(Vitest)_

Confirmação de e-mail
- [ ] (RF13) Com `?token=`, `POST /v1/autenticacao/email/confirmar` DEVE ser chamado uma única
  vez em modo estrito; o link do Mailpit DEVE liberar `/` para a conta nova. _(Vitest + e2e)_
- [ ] (RF14) SE a confirmação responder 400 `IDENTIDADE_TOKEN_INVALIDO`, ENTÃO o `EstadoVazio`
  DEVE aparecer com a ação certa para com e sem sessão. _(Vitest)_
- [ ] (RF15) Sem token e sem sessão, o app DEVE ir para `/entrar?voltar=%2Fconfirmar-email`;
  com sessão, "Reenviar e-mail" DEVE chamar a rota e mostrar o toast. _(Vitest)_
- [ ] (RF16) SE o reenvio responder 429 `IDENTIDADE_LIMITE_REENVIO`, ENTÃO o `detail` DEVE
  aparecer num `Aviso`. _(Vitest)_

Login
- [ ] (RF17) QUANDO o login responder `AUTENTICADO` com `?voltar=%2Fpedidos`, o app DEVE ir para
  `/pedidos`; com `voltar=//site.com`, para `/`; com `SEGUNDO_FATOR_EXIGIDO`, para
  `/entrar/segundo-fator?voltar=%2Fpedidos`. _(Vitest + e2e `login.spec.ts`)_
- [ ] (RF18) SE o login responder 401 `IDENTIDADE_CREDENCIAIS_INVALIDAS`, ENTÃO o `detail` DEVE
  aparecer, a senha DEVE ficar vazia e focada e a URL DEVE continuar `/entrar`. _(Vitest + e2e)_
- [ ] (RF19) Com `googleHabilitado: false`, o botão do Google NÃO DEVE existir; com `true`, o
  clique DEVE navegar para a URL da API com `retorno` saneado. _(Vitest + e2e `google-ausente.spec.ts`)_
- [ ] (RF20) `/entrar?erro=GOOGLE_FALHOU` DEVE mostrar a mensagem do mapa;
  `/entrar?erro=%3Cb%3Ex` DEVE mostrar a mensagem genérica sem o texto do parâmetro. _(Vitest)_
- [ ] (RF21) Com sessão válida, abrir `/entrar?voltar=%2Fcarteira` DEVE levar a `/carteira`. _(Vitest)_

Segundo fator
- [ ] (RF22) O campo do código do aplicativo DEVE ter `inputMode="numeric"` e
  `autocomplete="one-time-code"`; o `Segmentado` DEVE trocar para o código de recuperação. _(Vitest)_
- [ ] (RF23) QUANDO o código de recuperação for aceito, o app DEVE ir para o `voltar`.
  _(Vitest + e2e `dois-fatores.spec.ts`)_
- [ ] (RF24) SE a API responder 401 `IDENTIDADE_DESAFIO_INVALIDO`, ENTÃO o app DEVE mostrar o
  toast e ir para `/entrar` mantendo o `voltar`. _(Vitest)_

Senha
- [ ] (RF25) QUANDO o pedido responder 202, o formulário DEVE sumir e a `mensagem` da API
  aparecer. _(Vitest + e2e `senha.spec.ts`)_
- [ ] (RF26) QUANDO a redefinição responder 204, o app DEVE ir para `/entrar` com o toast; o
  login com a nova senha DEVE funcionar. _(Vitest + e2e `senha.spec.ts`)_
- [ ] (RF27) Sem `token` na URL, o `EstadoVazio` com "Pedir novo link" DEVE aparecer sem chamar
  a API. _(Vitest)_

Completar cadastro
- [ ] (RF28) QUANDO o documento válido for aceito, o app DEVE ir para `/`; com cadastro já
  completo, abrir a tela DEVE levar a `/`. _(Vitest)_

Minha conta
- [ ] (RF29) Com `temSenha: false` e `googleVinculado: true`, "Dados" DEVE mostrar "Google" e o
  link "Criar senha"; nenhum campo editável DEVE existir. _(Vitest)_
- [ ] (RF30) QUANDO "Ativar" for clicado, o `QrCode` DEVE ser exibido com `aria-label` e a
  chave com `BotaoCopiar`. _(Vitest + e2e `dois-fatores.spec.ts`)_
- [ ] (RF31) O `Modal` dos códigos NÃO DEVE fechar com Esc nem clique fora antes de marcar
  "Guardei"; depois de "Concluir", os códigos NÃO DEVEM estar no DOM nem no cache. _(Vitest)_
- [ ] (RF32) SE a ativação responder 409 `IDENTIDADE_SEGUNDO_FATOR_SEM_CONFIGURACAO`, ENTÃO a
  tela DEVE voltar ao botão "Ativar". _(Vitest)_
- [ ] (RF33) Com 2FA ativa e perfil `ADMIN`, o modal de desativação DEVE listar as áreas que
  deixarão de abrir. _(Vitest)_
- [ ] (RF34, RNF02) Depois dos e2e de cadastro, login e ativação, `localStorage` e
  `sessionStorage` DEVEM estar vazios de senha, segredo e códigos, e o console sem eles. _(e2e)_
- [ ] (RF35) A sessão com `atual: true` DEVE ter o selo "Esta sessão" e nenhum botão
  "Encerrar"; `agenteUsuario` de Chrome no macOS DEVE aparecer como "Chrome no macOS". _(Vitest)_
- [ ] (RF36) QUANDO "Encerrar" for confirmado, `DELETE /v1/sessoes/{id}` DEVE ser chamado e a
  lista recarregada; com 404, o toast "Essa sessão já tinha sido encerrada." DEVE aparecer. _(Vitest)_

Convites
- [ ] (RF37, RF38) Com sessão do mesmo e-mail, "Aceitar convite" DEVE chamar
  `POST /v1/convites/aceitar` e ir para `/` com o toast. _(Vitest)_
- [ ] (RF39) Sem sessão e `contaExistente: false`, o botão DEVE levar a `/cadastro?convite=`
  com o mesmo token; com `true`, a `/entrar` com `voltar` da página do convite. _(Vitest)_
- [ ] (RF40) Com sessão de outro e-mail, o `Aviso` DEVE mostrar os dois e-mails; com 400
  `ORGANIZACAO_CONVITE_INVALIDO`, o `EstadoVazio` DEVE aparecer. _(Vitest)_

2FA obrigatória
- [ ] (RF41) Com `exigeSegundoFator: true`, abrir `/organizacao/equipe` DEVE levar a
  `/conta/seguranca?obrigatoria=1&voltar=%2Forganizacao%2Fequipe`; usuário `SUPORTE` sem 2FA
  em `/plataforma` DEVE ir para `/conta/seguranca?obrigatoria=1&voltar=%2Fplataforma`. _(Vitest, roteador)_
- [ ] (RF42) QUANDO a ativação for concluída com `obrigatoria=1&voltar=%2Forganizacao%2Fequipe`,
  o app DEVE ir para `/organizacao/equipe`. _(Vitest)_
- [ ] (RF43) Com `exigeSegundoFator: true`, o aviso DEVE aparecer no layout e sumir com
  "Agora não". _(Vitest)_
- [ ] (RF44) SE uma mutação responder 403 `IDENTIDADE_SEGUNDO_FATOR_OBRIGATORIO`, ENTÃO o toast
  DEVE ter a ação "Ativar verificação em duas etapas" e a sessão NÃO DEVE ser encerrada. _(Vitest)_

Não funcionais
- [ ] (RNF01) O axe DEVE relatar zero violações `wcag2a`, `wcag2aa`, `wcag21aa` e `wcag22aa` nas
  seis telas; o login DEVE ser concluído só com teclado. _(e2e `acessibilidade.spec.ts`)_
- [ ] (RNF02) A CSP do `default.conf.template` DEVE conter `https://challenges.cloudflare.com`
  em `script-src` e `frame-src` e nenhuma outra origem nova. _(teste de arquivo)_
- [ ] (RNF04) Uma falha de rede no login NÃO DEVE gerar segunda chamada automática. _(Vitest)_
- [ ] (RNF06) `pnpm check` e `pnpm test:e2e:integrado` DEVEM passar. _(comandos)_

## Plano de implementação

1. Rodar `pnpm api:gerar` com o `openapi.json` atual da API e conferir os nomes gerados de
   `SessaoAtual`, enums de perfil e rotas desta spec.
2. Migrar a casca (ADR-010): guardas, menu do usuário, seletor de organização, saldo, sino,
   SSE, `perfis.ts`, `permissoes.ts`, `use-sessao.ts`, fixtures do e2e; apagar o provisório;
   `pnpm check` verde.
3. `configuracao.ts` com `VITE_TURNSTILE_CHAVE_SITE`, `.env.example`, CSP do nginx e teste
   de arquivo da CSP.
4. Carregador do script e componente Turnstile com testes (`window.turnstile` falso).
5. Guardas `redirecionarSeAutenticado` e `exigirSegundoFator`, rotas novas, lista de telas de
   acesso, `/dois-fatores` removida; aplicar a guarda em `/organizacao/*` e `/plataforma/*`.
6. `/entrar` (com botão do Google e mapa de erros) e `/entrar/segundo-fator`.
7. `/cadastro` (com convite) e `/confirmar-email` (dois modos).
8. `/esqueci-senha` e `/redefinir-senha`.
9. `/completar-cadastro`.
10. `QrCode` em `compartilhado/ui` com teste e entrada no catálogo; dependência `uqr`.
11. `/conta` com abas e "Dados"; `/conta/seguranca` (ativar, códigos, novos códigos,
    desativar, modo `obrigatoria`).
12. `/conta/sessoes` com `descrever-agente.ts`.
13. `/convites/aceitar`.
14. `sessao.encerrada` no SSE; aviso de 2FA no layout; ação de 2FA no tratamento global.
15. Playwright integrado: config, script, `globalSetup`, apoios (Turnstile, Mailpit, conta,
    TOTP), `@axe-core/playwright`; stub do Turnstile também nas fixtures da 001.
16. Fluxos e2e integrados desta spec e README (como subir a API local para o e2e).
17. `pnpm check` e `pnpm test:e2e:integrado`; registrar ADR-002 no PRD técnico.

## Skills relacionadas

- `.agents/skills/arquitetura/` — pastas `acesso` e `conta`, guardas por middleware, rotas `lazy`.
- `.agents/skills/componentes-design/` — `Cartao`, `Segmentado`, `Modal`, `TabelaDados`,
  `QrCode` novo no catálogo, acessibilidade.
- `.agents/skills/consumo-api/` — cliente Orval, mutator, `meta.erroTratadoNaTela`, SSE.
- `.agents/skills/formularios-erros/` — esquema gerado, `erros[]` nos campos, mensagens por código.
- `.agents/skills/seguranca/` — cookie de sessão, Turnstile, CSP, `caminhoSeguro`, nada em armazenamento.
- `.agents/skills/convencoes/` — nomes em português, datas em `America/Sao_Paulo`.
- `.agents/skills/tecnologias/orval/`, `tecnologias/tanstack-query/`, `tecnologias/react-router/`,
  `tecnologias/vite/`, `tecnologias/vitest/`, `tecnologias/playwright/`, `tecnologias/docker/`.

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
