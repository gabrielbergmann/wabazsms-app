---
name: react
description: >-
  Idioms do React 19.3 com React Compiler no wabazsms-app: componentes e hooks em
  português, ref como prop, estado mínimo e derivado na renderização, efeitos só para
  sistemas externos com limpeza, useEffectEvent, Suspense, formulários com React Hook
  Form e Zod, acessibilidade WCAG 2.2 AA e renderização segura. Use ao criar ou alterar
  componente, hook, página, formulário, efeito, estado ou memorização. Palavras-gatilho:
  componente, hook, useState, useEffect, useMemo, useCallback, forwardRef, Suspense,
  formulário, useForm, zodResolver, acessibilidade, dangerouslySetInnerHTML. Não use
  para estilo e tokens (tailwind-shadcn) nem para dados do servidor (tanstack-query).
---

# React no wabazsms-app

## Visão geral

React 19.3 com React Compiler ligado. O componente é só apresentação: dado do servidor
vem do TanStack Query, regra de negócio vem da API. O objetivo desta skill é manter
componentes puros (o compilador e o modo Strict dependem disso) e evitar os erros
clássicos de estado duplicado e efeito desnecessário.

## Regras (faça)

- **Função com exportação nomeada, props em português, `ref` como prop comum.** Desde
  o React 19 `forwardRef` não é necessário (e será descontinuado).

  ```tsx
  // src/compartilhado/ui/entrada.tsx
  type PropsEntrada = ComponentProps<typeof Input> & { temErro?: boolean };

  export function Entrada({ temErro = false, ref, ...props }: PropsEntrada) {
    return <Input ref={ref} aria-invalid={temErro || undefined} {...props} />;
  }
  ```

- **Derive durante a renderização.** Valor que sai de props ou estado é variável, não
  estado. Para reiniciar o estado ao trocar de item, use `key`.

  ```tsx
  const totalCentavos = itens.reduce((soma, item) => soma + item.valorCentavos, 0);
  <FormularioCancelamento key={idPedido} idPedido={idPedido} />
  ```

- **Estado no lugar certo.** Servidor: hook gerado do Orval. Filtros, página e ordem:
  URL (`useFiltrosUrl`). Interface (modal aberto, etapa): `useState` local.

- **Efeito só para sistema externo, sempre com limpeza.** EventSource,
  `ResizeObserver`, API do navegador. Ação do usuário vai no manipulador do evento.
  Lógica que precisa do valor mais recente sem reabrir a conexão vai em
  `useEffectEvent`.

  ```tsx
  const aoReceber = useEffectEvent((pedido: Pedido) => avisarSeCodigoChegou(pedido));
  useEffect(() => {
    const fonte = abrirFluxoEventos(caminho);
    fonte.addEventListener('message', (e) => aoReceber(converterEvento(e)));
    return () => fonte.close();
  }, [caminho]);
  ```

- **Deixe a memorização com o compilador.** Código novo sem `useMemo`/`useCallback`/
  `memo` por padrão; use-os só como escape documentado (ex.: valor usado como
  dependência de efeito). Não remova memorização existente sem testar.

- **Formulário = React Hook Form + `zodResolver`**, ligado ao `CampoFormulario`.
  Deixe os tipos serem inferidos do esquema; para observar campo use `useWatch`.

  ```tsx
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(esquemaRecarga),
    mode: 'onTouched',
  });

  <form onSubmit={handleSubmit((dados) => recarregar.mutate({ data: dados }))} noValidate>
    <CampoFormulario rotulo="Valor da recarga" erro={errors.valor?.message}>
      <Entrada inputMode="decimal" {...register('valor')} />
    </CampoFormulario>
  </form>
  ```

  Actions do React (`useActionState`) só em ação mínima sem validação por campo (ex.:
  "Reenviar e-mail"). Detalhes de erro e confirmação na skill `formularios-erros`.

- **Carregamento pelo componente único.** `isPending` do hook com `Carregando`;
  `<Suspense>` com `useSuspenseQuery` só em página inteira, com o mesmo `Carregando` no
  `fallback` e fronteira de erro.

- **Acessibilidade (RNF-14).** HTML semântico (`button` para ação, `Link` para
  navegação), ids com `useId`, primitivas do shadcn/ui para diálogo, menu e seleção,
  `aria-label` em botão só com ícone, estado nunca só por cor.

- **Chave de lista é o id (UUID)**, nunca o índice.

## Anti-padrões (não faça)

- Efeito para derivar estado ou reagir a evento do usuário.

  ```tsx
  // errado: renderização dupla e valor velho por um quadro
  const [total, setTotal] = useState(0);
  useEffect(() => setTotal(itens.reduce((s, i) => s + i.valorCentavos, 0)), [itens]);
  ```

- Copiar dado do servidor para `useState`, Context ou store global.
- `dangerouslySetInnerHTML` com qualquer dado da API ou do usuário (constituição,
  seção 11), ou montar HTML em string para `innerHTML`.

  ```tsx
  // errado: XSS
  <div dangerouslySetInnerHTML={{ __html: landing.descricao }} />
  ```

- `forwardRef`, `<Contexto.Provider>` e `useMemo` "por garantia" em código novo.
- `watch()` do React Hook Form (o compilador pula o componente); use `useWatch`.
- Mutar props, estado ou dado do cache (`itens.push`, `pedido.status = ...`).
- Efeito sem limpeza (no modo Strict vira conexão duplicada).
- `fetch` ou `EventSource` solto no componente.
- `div` com `onClick` no lugar de `button`; id fixo em componente reutilizado.
- `useForm<T>` com um só genérico em esquema com `.default()` ou transformação.

## Referências

- Guia: `../wabazsms-docs/guias/tecnologias/react.md`
- Constituição: `.agents/rules/AGENTS.md` (seções 3, 4, 9, 11)
- Skills relacionadas: `tecnologias/tanstack-query`, `tecnologias/tailwind-shadcn`,
  `tecnologias/vite`, `componentes-design`, `formularios-erros`, `consumo-api`,
  `convencoes`
