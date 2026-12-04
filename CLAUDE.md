# CLAUDE.md — wabazsms-app

> Aplicação web do WabazSMS (React + Vite), para clientes e para o painel da Cronn.
> Lido no início de toda sessão do Claude Code.

## Constituição

Siga **integralmente** as regras em [.agents/rules/AGENTS.md](.agents/rules/AGENTS.md).

## Contexto de produto

- PRD técnico deste repositório: [.spec/prd.md](.spec/prd.md)
- PRD do produto (fonte de verdade): `../wabazsms-docs/prd.md`
- Protótipo visual: `../wabazsms-docs/prototipo/`
- Specs de feature: `.spec/specs/`
- Guias de referência: `../wabazsms-docs/guias/`

## Skills do projeto

Vivem em `.agents/skills/` (expostas via `.claude/skills/`) e carregam pela descrição.

| Skill | Quando carregar |
|---|---|
| `arquitetura` | Pastas por funcionalidade, rotas, camadas do front |
| `convencoes` | Nomes em português, arquivos, commits |
| `seguranca` | Sessão por cookie, XSS, variáveis públicas, permissões na tela |
| `componentes-design` | Componentes únicos, tokens do protótipo, tabelas, filtros, modais |
| `formularios-erros` | Formulários, validação, mensagens amigáveis, Problem Details |
| `consumo-api` | Cliente Orval, TanStack Query, SSE, idempotência |
| `tecnologias/*` | React, Vite, Tailwind e shadcn, TanStack Query, React Router, Orval, Vitest, Playwright, Docker |

## Comandos

> Os scripts são criados pela spec de fundação. Até lá, os comandos não existem.

```bash
pnpm install          # instalar dependências
pnpm check            # format + lint + typecheck + testes unitários (obrigatório antes de concluir)
pnpm test:e2e         # Playwright nos fluxos críticos
pnpm api:gerar        # regenerar o cliente da API a partir do OpenAPI (Orval)
```

## Convenções não óbvias

- Código em português, sem acento (`usePedidos`, `TabelaDados`, `funcionalidades/carteira`).
- Nunca recriar um padrão de interface que já existe em `src/compartilhado/ui`.
- Nunca escrever chamada HTTP à mão: usar o cliente gerado pelo Orval.
- Sem CI e sem gancho de pré-commit: `pnpm check` é a única barreira.
