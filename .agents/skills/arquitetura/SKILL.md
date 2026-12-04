---
name: arquitetura
description: >-
  Estrutura de pastas, camadas e fronteiras do wabazsms-app (React + Vite): src/app,
  src/compartilhado e src/funcionalidades, rotas por área e por perfil, layout com menu
  lateral e saldo, e onde mora cada tipo de estado. Use ao criar ou mover arquivo,
  criar funcionalidade, página ou rota, decidir onde colocar um componente, hook ou
  utilitário, ou ao importar algo de outra pasta. Palavras-gatilho: nova tela, nova
  rota, nova funcionalidade, onde colocar, importar de, estado global, contexto,
  organização ativa. Não use para tokens visuais (componentes-design) nem para regras
  de chamada à API (consumo-api).
---

# Arquitetura do wabazsms-app

## Visão geral

O app é só interface: toda regra de negócio vive na API (`.spec/prd.md`, seção
Responsabilidade). A arquitetura existe para que cada padrão exista uma vez, cada
funcionalidade seja isolada e os dados do servidor tenham uma única fonte (o cache do
TanStack Query).

```
src/
  app/                         # composição: roteador, provedores, layout, guardas
    roteador.tsx
    provedores.tsx             # QueryClientProvider, Toaster, Tooltip etc.
    layout/                    # menu lateral, cabeçalho com saldo, troca de organização
    guardas/                   # RotaAutenticada, RotaPorPerfil
    estilos/                   # tokens.css e estilos globais (ver componentes-design)
  compartilhado/
    ui/                        # componentes únicos (TabelaDados, Modal, Aviso...)
    api/
      gerado/                  # saída do Orval: NUNCA editar à mão
      cliente-http.ts          # mutator do Orval (cookie, Idempotency-Key, Problem Details)
      sse.ts                   # abertura de fluxos SSE (ver consumo-api)
    hooks/                     # hooks genéricos (useFiltrosUrl, useCopiar...)
    utilitarios/               # dinheiro, datas, documento (CPF/CNPJ)...
    dominio/                   # rótulos e tons de enums usados por mais de uma funcionalidade
  funcionalidades/
    <funcionalidade>/
      paginas/                 # um arquivo por rota
      componentes/             # componentes só desta funcionalidade
      hooks/                   # composição de hooks gerados + lógica de tela
      esquemas/                # esquemas Zod de formulário
      rotas.tsx                # rotas da funcionalidade (lazy)
```

## Regras (faça)

- **Uma pasta por área do PRD técnico.** As áreas vêm de `.spec/prd.md` (Áreas e
  telas). Nomes sugeridos, até a spec de fundação fixar os definitivos; se já existir
  pasta, siga o que existe:

  | Área (PRD) | Pasta |
  |---|---|
  | Acesso | `funcionalidades/acesso` |
  | Visão geral | `funcionalidades/visao-geral` |
  | Números | `funcionalidades/pedidos` |
  | Integrações | `funcionalidades/integracoes-meta` |
  | Landing de verificação | `funcionalidades/landings` |
  | Financeiro | `funcionalidades/carteira` |
  | Organização | `funcionalidades/organizacao` |
  | Plataforma (Cronn) | `funcionalidades/plataforma` |

  O Gerador de Links do protótipo **não** tem pasta: está em
  `[NECESSITA CLARIFICAÇÃO: o Gerador de Links do protótipo entra no produto?]`.
  Pergunte antes de criar.

- **Respeite a direção das importações.** `app` importa de `funcionalidades` e
  `compartilhado`; `funcionalidades` importa só de `compartilhado` e de si mesma;
  `compartilhado` não importa de ninguém acima dele. Motivo: uma funcionalidade pode
  mudar ou sair sem quebrar outra. A regra deve estar no ESLint (ver guia
  `../wabazsms-docs/guias/tecnologias/typescript-eslint-prettier.md`).

  ```ts
  // src/funcionalidades/visao-geral/paginas/pagina-visao-geral.tsx
  import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
  import { useObterSaldo } from '@/compartilhado/api/gerado/carteira'; // hook gerado: permitido
  import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
  ```

- **Precisou de algo de outra funcionalidade? Suba para `compartilhado`.** Se o
  dashboard precisa do selo de status do pedido, o mapa `status → rótulo/tom` vai para
  `compartilhado/dominio/status-pedido.ts` e as duas funcionalidades o usam.

- **Rotas por área, com carregamento preguiçoso.** Cada funcionalidade exporta suas
  rotas; o `app/roteador.tsx` só as compõe e aplica as guardas. Caminhos abaixo são
  ilustrativos: os definitivos saem da spec de fundação.

  ```tsx
  // src/funcionalidades/carteira/rotas.tsx
  import type { RouteObject } from 'react-router';

  export const rotasCarteira: RouteObject[] = [
    { path: 'carteira', lazy: () => import('./paginas/pagina-carteira') },
    { path: 'carteira/extrato', lazy: () => import('./paginas/pagina-extrato') },
  ];
  ```

  ```tsx
  // src/app/roteador.tsx
  const roteador = createBrowserRouter([
    { path: '/entrar', lazy: () => import('@/funcionalidades/acesso/paginas/pagina-entrar') },
    {
      element: <RotaAutenticada />,               // sem sessão: vai para /entrar
      children: [
        {
          element: <LayoutPrincipal />,           // menu lateral + cabeçalho com saldo
          children: [
            ...rotasVisaoGeral,
            ...rotasPedidos,
            { element: <RotaPorPerfil perfis={['admin', 'financeiro']} />, children: rotasCarteira },
            { path: 'plataforma', element: <RotaPorPerfil perfis={['super_admin', 'suporte']} />, children: rotasPlataforma },
          ],
        },
      ],
    },
  ]);
  ```

- **Guardas por perfil são conveniência, não segurança.** `RotaPorPerfil` esconde o
  que o usuário não pode usar; quem decide é a API (403). A matriz de permissões está
  em `[NECESSITA CLARIFICAÇÃO: confirmar a matriz de permissões]` no PRD do produto:
  ao implementar uma guarda que dependa das linhas em aberto (Financeiro ver pedidos,
  Operador ver saldo), pergunte. Os valores do perfil vêm do contrato gerado, não de
  string escrita à mão. Ver skill `seguranca`.

- **Layout principal único.** Menu lateral (largura `--sidebar-w`, 248px), cabeçalho
  fixo de 52px com trilha, chip de saldo e troca de organização, área de página com
  largura máxima de 1280px. O saldo do cabeçalho usa o hook gerado de saldo, o mesmo
  cache que a carteira usa, para não haver dois valores na tela.

- **Estado do servidor só no TanStack Query.** Dado que veio da API mora no cache;
  a tela lê pelo hook gerado. Filtros, ordenação e página moram na URL
  (`useFiltrosUrl` em `compartilhado/hooks`), para o link ser compartilhável e o botão
  voltar funcionar. Estado de interface (modal aberto, etapa do assistente) é
  `useState` local.

  ```tsx
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosPedidos);
  const { data, isPending } = useListarPedidos(filtros); // nome ilustrativo; o real vem do Orval
  ```

- **Troca de organização limpa o cache.** Todo dado pertence a uma organização
  (Glossário do PRD). Ao trocar a organização ativa (RF-ORG-02), limpe o cache inteiro
  antes de navegar, para nenhum dado da organização anterior aparecer.

  ```ts
  async function trocarOrganizacao(id: string) {
    await mutacaoTrocar.mutateAsync({ id });
    queryClient.clear();
    navegar('/');
  }
  ```

  Como a organização ativa chega à API (sessão, cabeçalho ou caminho) é definido pelo
  contrato. Não presuma: confira o cliente gerado ou pergunte.

- **Teste ao lado do arquivo.** `pagina-extrato.tsx` e `pagina-extrato.spec.tsx` na
  mesma pasta; cobertura mínima de 80% (constituição, seção 8).

## Anti-padrões (não faça)

- Importar de outra funcionalidade. Cria acoplamento oculto e ciclos.

  ```ts
  // errado
  import { TabelaPedidos } from '@/funcionalidades/pedidos/componentes/tabela-pedidos';
  // dentro de funcionalidades/visao-geral
  ```

- Copiar dado do servidor para `useState`, Context ou store global. O cache deixa de
  ser a fonte de verdade e a tela mostra valor velho depois de uma mutação.

  ```tsx
  // errado
  const { data } = useObterSaldo();
  const [saldo, setSaldo] = useState(data?.disponivel);
  ```

- Criar `utils/`, `helpers/` ou `components/` soltos na raiz de `src/`. Tudo tem lugar
  na árvore acima.
- Instalar biblioteca de estado global (Redux, Zustand) sem pedido. Não há caso no
  PRD que o TanStack Query, a URL e o estado local não cubram.
- Editar `src/compartilhado/api/gerado/`. Ele é sobrescrito por `pnpm api:gerar`.
- Colocar regra de negócio na tela (calcular preço, decidir provedor, validar saldo
  como autoridade). A API decide; a tela só exibe e pré-valida.

## Referências

- Constituição: `.agents/rules/AGENTS.md` (seções 4 e 9)
- PRD técnico: `.spec/prd.md` (Áreas e telas, Diferenças em relação ao protótipo)
- PRD do produto: `../wabazsms-docs/prd.md` (Glossário, Matriz de permissões, ADR-010)
- Guias: `../wabazsms-docs/guias/tecnologias/react-router.md`,
  `../wabazsms-docs/guias/tecnologias/tanstack-query.md`,
  `../wabazsms-docs/guias/tecnologias/typescript-eslint-prettier.md`
- Skills relacionadas: `componentes-design`, `consumo-api`, `seguranca`, `convencoes`
