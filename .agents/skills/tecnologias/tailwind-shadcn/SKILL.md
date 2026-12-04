---
name: tailwind-shadcn
description: >-
  Tailwind CSS 4 e shadcn/ui no wabazsms-app: configuração por CSS com @theme e
  @theme inline, tokens do protótipo mapeados para o tema e para as variáveis do
  shadcn, componentes do shadcn em src/compartilhado/ui/base envolvidos pelos
  componentes únicos do projeto, CLI do shadcn, cva, cn e ícones Lucide. Use ao
  estilizar, criar token, adicionar ou alterar componente do shadcn, mexer em
  globais.css, tokens.css ou components.json. Palavras-gatilho: tailwind, classe,
  @theme, token, cor, raio, sombra, fonte Inter, shadcn add, components.json, Base UI,
  Radix, cva, cn, lucide. Não use para o catálogo e o comportamento dos componentes
  únicos (componentes-design).
---

# Tailwind CSS e shadcn/ui no wabazsms-app

## Visão geral

Tailwind 4 (configuração em CSS) mais shadcn/ui como matéria-prima de componentes
acessíveis. A regra do projeto: shadcn mora em `src/compartilhado/ui/base/` e só os
componentes únicos de `src/compartilhado/ui` o usam; toda cor, raio, sombra e fonte
vem de token do protótipo.

## Regras (faça)

- **Configuração só em CSS.** `src/app/estilos/globais.css` tem `@import
  "tailwindcss"`, `tw-animate-css`, `shadcn/tailwind.css` e `./tokens.css`; não existe
  `tailwind.config.js`. A fonte entra em `src/main.tsx` com
  `import '@fontsource-variable/inter'`.

- **Token em três camadas.** Valor do protótipo em `:root` (`--cor-destaque:
  #0f7a52`), variável do shadcn apontando para o token (`--ring: var(--cor-destaque)`),
  e `@theme inline` gerando a classe (`--color-destaque: var(--cor-destaque)`).
  Variável que referencia outra vai sempre em `@theme inline`.

  ```css
  @theme inline {
    --color-destaque: var(--cor-destaque);
    --color-texto-2: var(--cor-texto-2);
    --radius-cartao: var(--raio-lg);
    --shadow-pop: var(--sombra-pop);
    --font-sans: "Inter Variable", Inter, ui-sans-serif, system-ui, sans-serif;
  }
  ```

- **Mapeie certo as variáveis do shadcn.** `--primary` é o escuro do botão primário
  (`--cor-texto`); `--accent` é o fundo neutro de hover (`--cor-superficie-3`), **não**
  o verde; o verde é `destaque` e `--ring`. `--radius: var(--raio)` (8px); para 12px
  use `rounded-cartao`, não `rounded-xl` (que vale 1,4× = 11,2px).

- **Componente novo do shadcn: veja, adicione, envolva.**

  ```bash
  pnpm dlx shadcn@latest add dialog --dry-run   # o que vai escrever
  pnpm dlx shadcn@latest add dialog             # grava em src/compartilhado/ui/base/
  ```

  Depois crie ou evolua o componente do projeto que o envolve, com teste:

  ```tsx
  // src/compartilhado/ui/modal.tsx
  import { Dialog, DialogContent, DialogTitle } from '@/compartilhado/ui/base/dialog';

  export function Modal({ titulo, estaAberto, aoFechar, children }: PropsModal) {
    return (
      <Dialog open={estaAberto} onOpenChange={(aberto) => !aberto && aoFechar()}>
        <DialogContent className="rounded-modal shadow-pop">
          <DialogTitle>{titulo}</DialogTitle>
          {children}
        </DialogContent>
      </Dialog>
    );
  }
  ```

  Props e exports variam entre Base UI e Radix: leia o arquivo gerado em `base/`.

- **Base única no projeto.** A base (Base UI é a padrão do shadcn desde 02/07/2026;
  Radix com `-b radix`) é fixada no `init` pela spec de fundação. Ao copiar exemplo da
  documentação, use a aba da base do projeto. Confira com
  `pnpm dlx shadcn@latest info`.

- **Variantes com `cva` e classes de token; junção com `cn`.**

  ```tsx
  const variantesBotao = cva('inline-flex h-(--altura-botao) items-center gap-2 rounded-padrao px-3', {
    variants: {
      variante: {
        primario: 'bg-primary text-primary-foreground',
        destaque: 'bg-destaque text-white hover:bg-destaque-hover',
      },
    },
    defaultVariants: { variante: 'primario' },
  });
  ```

- **Classe inteira, nunca montada.** O Tailwind lê o código como texto.

  ```ts
  const classePorTom = { sucesso: 'bg-destaque-suave text-destaque', erro: 'bg-perigo-suave text-perigo' } as const;
  ```

- **Ícones Lucide**, com `aria-hidden` quando decorativos e `aria-label` no botão só
  com ícone.

- **Ajuste em `base/` mínimo e comentado.** O código é nosso, mas `add --overwrite`
  sobrescreve; use `add --diff` para ver a diferença com o registro.

## Anti-padrões (não faça)

- Cor, raio ou sombra soltos, ou da paleta padrão.

  ```tsx
  // errado
  <div className="bg-[#0f7a52] rounded-[10px] text-zinc-500 shadow-lg" />
  ```

- Página ou funcionalidade importando de `@/compartilhado/ui/base/`.
- Copiar um componente do shadcn para dentro de `funcionalidades/` e alterá-lo ali.
- `tailwind.config.js`, `@apply` espalhado em CSS de página, ou `'bg-' + tom`.
- Usar `bg-accent` esperando o verde do protótipo.
- Criar tema escuro (`.dark`, `dark:`) sem pedido: o protótipo não tem.
- Trocar `style`, `baseColor` ou `cssVariables` do `components.json` depois do `init`;
  misturar componentes de Radix e Base UI.
- Carregar a Inter por link do Google Fonts.

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/tailwind-shadcn.md`
- Tokens e catálogo: skill `componentes-design`
- Constituição: `.agents/rules/AGENTS.md` (seção 4)
- Protótipo: `../wabazsms-docs/prototipo/Ativa · Protótipo de ativação WhatsApp (Copy).html`
- Skills relacionadas: `tecnologias/react`, `tecnologias/vite`, `componentes-design`,
  `arquitetura`
