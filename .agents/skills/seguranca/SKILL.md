---
name: seguranca
description: >-
  Regras de segurança do front do wabazsms-app: sessão por cookie HttpOnly da API
  (nada em localStorage ou sessionStorage), proibição de dangerouslySetInnerHTML,
  variáveis VITE_* públicas, permissões na tela como simples conveniência (a API
  decide), 2FA TOTP, Cloudflare Turnstile no cadastro e no login, logout em 401,
  redirecionamento seguro e exibição única de chave de API. Use ao mexer em login,
  cadastro, sessão, logout, 2FA, Turnstile, guarda de rota, perfil, permissão, chave
  de API, webhook, variável de ambiente, HTML vindo de fora ou link externo.
  Palavras-gatilho: token, cookie, storage, XSS, permissão, perfil, 2FA, Turnstile,
  401, 403, segredo, env. Não use para tratamento visual de erro (formularios-erros).
---

# Segurança no wabazsms-app

## Visão geral

O navegador não guarda segredo nenhum: a sessão é um cookie `HttpOnly` emitido pela
API (ADR-004, RNF-04), e toda decisão de acesso é da API. O app só evita expor dado,
não executa HTML de fora e trata a sessão expirada sem deixar a tela em estado
inconsistente. A meta do produto é OWASP ASVS nível 2 (Restrições do PRD).

## Regras (faça)

- **Sessão só pelo cookie.** Toda chamada sai do `cliente-http.ts` com
  `credentials: 'include'`; o app não lê, não copia e não guarda token. Para saber
  quem está logado, consulte o endpoint de sessão da API pelo hook gerado.

  ```ts
  // src/compartilhado/api/cliente-http.ts (trecho)
  const resposta = await fetch(url, { ...opcoes, credentials: 'include' });
  ```

- **401 encerra a sessão local.** Ao receber 401 em qualquer chamada: limpe o cache
  do TanStack Query e vá para a tela de entrada guardando o caminho atual para voltar
  depois. Um único ponto faz isso (o `QueryCache`/`MutationCache` em
  `app/provedores.tsx`), não cada tela.

  ```ts
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (erro) => tratarSessaoExpirada(erro) }),
    mutationCache: new MutationCache({ onError: (erro) => tratarSessaoExpirada(erro) }),
  });

  function tratarSessaoExpirada(erro: unknown) {
    if (erro instanceof ErroApi && erro.status === 401) {
      queryClient.clear();
      const voltar = window.location.pathname + window.location.search;
      roteador.navigate(`/entrar?voltar=${encodeURIComponent(voltar)}`, { replace: true });
    }
  }
  ```

- **Redirecionamento só para caminho interno.** O `voltar` depois do login é
  validado; qualquer coisa que não comece com uma única `/` vira `/`. Evita
  redirecionamento aberto para site de phishing.

  ```ts
  export function caminhoSeguro(voltar: string | null): string {
    return voltar && voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : '/';
  }
  ```

- **403 não derruba a sessão.** Mostre a mensagem amigável do Problem Details
  ("Você não tem permissão para...") e mantenha o usuário logado. Ver skill
  `formularios-erros`.

- **Permissão na tela é só conveniência.** Esconda ou desabilite o que o perfil não
  pode usar, para não frustrar o usuário, mas nunca trate isso como proteção: a API
  responde 403 de qualquer jeito. Use uma função única de permissão, alimentada pelo
  perfil que a API devolve.

  ```tsx
  // src/compartilhado/hooks/use-permissao.ts
  export function usePermissao(acao: AcaoTela): boolean {
    const { data: sessao } = useObterSessao(); // hook gerado; nome ilustrativo
    return sessao ? acoesPorPerfil[sessao.perfil].includes(acao) : false;
  }

  // na tela
  {usePermissao('recarregar') && <Botao variante="destaque">Adicionar saldo</Botao>}
  ```

  A tabela `acoesPorPerfil` espelha a Matriz de permissões do PRD do produto, que está
  em `[NECESSITA CLARIFICAÇÃO: confirmar a matriz de permissões]` (em especial
  Financeiro ver pedidos e Operador ver saldo). Ao depender dessas linhas, pergunte.

- **2FA (RF-AUT-08 e RF-AUT-09).** TOTP por aplicativo autenticador, com códigos de
  recuperação. O QR Code e o segredo vêm da API e são exibidos só na tela de
  ativação, sem guardar em cache depois de concluída. Os códigos de recuperação
  aparecem uma vez, com botão de copiar e aviso para guardar. Quando a API recusar o
  acesso por falta de 2FA (Admin ou perfil da plataforma), leve o usuário à ativação;
  o código de erro que identifica esse caso vem do contrato, não presuma.

- **Turnstile no cadastro e no login (RF-AUT-07).** O widget gera um token que vai
  junto do formulário para a API; a validação é da API. A chave do site é pública e
  vem de variável `VITE_*`. Detalhes no guia
  `../wabazsms-docs/guias/integracoes/cloudflare-turnstile.md`.

  ```tsx
  <Turnstile chaveSite={import.meta.env.VITE_TURNSTILE_CHAVE_SITE} aoVerificar={definirTokenTurnstile} />
  ```

- **Login com Google (RF-AUT-03).** O fluxo OIDC com PKCE é conduzido conforme o
  guia `../wabazsms-docs/guias/integracoes/google-oauth.md` e a spec da
  funcionalidade; o app não recebe nem guarda token do Google.

- **Variáveis `VITE_*` são públicas.** Vão no JavaScript entregue ao navegador.
  Só endereço da API, chave de site do Turnstile e similares. Declare os tipos em
  `vite-env.d.ts`.

- **Segredo mostrado uma vez some depois.** Chave de API (RF-API-03) e segredo de
  webhook aparecem num `Modal` com botão de copiar e aviso de que não serão exibidos
  de novo. Ao fechar, descarte o valor (estado local zerado, nada no cache). Tokens da
  Meta nunca chegam ao app (RF-META-02).

  ```tsx
  const criar = useCriarChaveApi({ mutation: { gcTime: 0 } });
  // exibe criar.data.chave no modal; ao fechar: criar.reset()
  ```

- **Dados sensíveis fora do console, da URL e do analytics.** Código recebido, CPF,
  CNPJ, chave e senha não vão para `console.log`, parâmetro de URL nem evento de
  medição. O código do SMS é exibido na tela do pedido e pode ser copiado, nada além.

- **Encerrar sessões (RF-AUT-11).** A tela de segurança lista as sessões ativas
  pela API e permite encerrá-las; ao encerrar a sessão atual, aplique o mesmo
  tratamento do 401.

- **Links externos** com `target="_blank"` levam `rel="noopener noreferrer"`. Links
  para a landing de verificação publicada (`*.lp.cronn.dev`) também: é conteúdo do
  cliente, não confiável (ADR-011).

## Anti-padrões (não faça)

- Guardar token, sessão, perfil ou dado pessoal em `localStorage`,
  `sessionStorage`, IndexedDB ou cookie criado por JavaScript. Qualquer XSS lê tudo.

  ```ts
  // errado
  localStorage.setItem('token', resposta.token);
  ```

- Renderizar HTML vindo da API ou do usuário. Conteúdo da landing de verificação é
  não confiável (RF-LP-05, ADR-011); a prévia dentro do app monta o layout com
  componentes React a partir dos campos, nunca com HTML pronto.

  ```tsx
  // errado
  <div dangerouslySetInnerHTML={{ __html: landing.textoInstitucional }} />
  ```

- Usar a ocultação de um botão como controle de acesso, ou pular a chamada porque
  "o perfil não pode". Quem decide é a API.
- Pôr segredo em `VITE_*` (chave do Mercado Pago, da Meta, de provedor, de IA). Esses
  segredos só existem na API.
- Tratar 401 em cada tela, ou ignorá-lo e deixar a tela mostrando dado de outra
  sessão.
- `window.location.href = params.get('voltar')` sem validar.
- Exibir mensagem técnica de erro de autenticação ("invalid_grant", "CSRF token
  mismatch"). Ver `formularios-erros`.

## Pontos em aberto

- Proteção contra CSRF (RNF-04): se a API exigir cabeçalho anti-CSRF, ele é
  adicionado só no `cliente-http.ts`. O mecanismo vem da spec da API; não invente.
- PIN de duas etapas da WABA (RF-META-06):
  `[NECESSITA CLARIFICAÇÃO: o PIN é definido pelo cliente ou gerado pela plataforma? Ele é guardado (criptografado) ou só exibido uma vez?]`.
  A tela de ativação depende disso: pergunte.

## Referências

- Constituição: `.agents/rules/AGENTS.md` (seção 11)
- PRD do produto: `../wabazsms-docs/prd.md` (RF-AUT-*, RF-API-03, RF-META-02,
  RF-LP-05, RNF-04, RNF-08, ADR-004, ADR-011)
- Guias: `../wabazsms-docs/guias/integracoes/cloudflare-turnstile.md`,
  `../wabazsms-docs/guias/integracoes/google-oauth.md`,
  `../wabazsms-docs/guias/tecnologias/vite.md`
- Skills relacionadas: `consumo-api`, `formularios-erros`, `arquitetura`
