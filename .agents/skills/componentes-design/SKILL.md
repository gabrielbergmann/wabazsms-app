---
name: componentes-design
description: >-
  Sistema visual e catálogo de componentes únicos do wabazsms-app: tokens reais
  extraídos do protótipo (cores, fonte Inter, raios, sombra, espaçamentos), mapeamento
  para Tailwind e shadcn/ui, e os componentes de src/compartilhado/ui (TabelaDados com
  filtros, ordenação e paginação, BarraFiltros, SeletorDropdown, Modal, Gaveta, Aviso,
  Toast, CampoFormulario, CabecalhoPagina, EstadoVazio, Carregando, SeloStatus, Stepper,
  CartaoMetrica e outros), como evoluir um componente sem quebrar usos e
  acessibilidade WCAG 2.2 AA. Use ao criar ou alterar qualquer tela, componente visual,
  tabela, filtro, dropdown, modal, gaveta, toast, badge, cor, espaçamento ou estilo.
  Não use para regras de validação (formularios-erros) nem de dados (consumo-api).
---

# Componentes e design do wabazsms-app

## Visão geral

Cada padrão de interface existe **uma vez** em `src/compartilhado/ui` e todas as
páginas o reutilizam (constituição, seção 4). Ninguém deve abrir duas páginas e achar a
mesma tabela, filtro ou modal feitos de jeitos diferentes. A identidade visual é a do
protótipo `../wabazsms-docs/prototipo/`, traduzida em tokens.

## Tokens (valores reais do protótipo)

Ficam como variáveis CSS em `src/app/estilos/tokens.css` e são expostos ao Tailwind e
ao shadcn/ui. Os nomes de token em português são proposta; se a spec de fundação fixar
outros, siga-a, mas os **valores** são estes.

| Variável do protótipo | Token do projeto | Valor | Uso |
|---|---|---|---|
| `--bg` | `--cor-fundo` | `#fafaf9` | fundo da página, menu lateral, cabeçalho de tabela |
| `--surface` | `--cor-superficie` | `#fff` | cartão, modal, campo |
| `--surface-2` | `--cor-superficie-2` | `#f5f5f3` | caixa de resumo, caixa do código |
| `--surface-3` | `--cor-superficie-3` | `#efefec` | hover, item ativo, badge neutro |
| `--border` | `--cor-borda` | `#e8e7e3` | bordas e divisórias |
| `--border-strong` | `--cor-borda-forte` | `#d8d7d1` | borda de campo e botão |
| `--text` | `--cor-texto` | `#171716` | texto principal, botão primário |
| `--text-2` | `--cor-texto-2` | `#55554f` | texto secundário |
| `--text-3` | `--cor-texto-3` | `#8b8a84` | texto auxiliar, ícones |
| `--accent` | `--cor-destaque` | `#0f7a52` | ação de destaque, sucesso, foco |
| `--accent-hover` | `--cor-destaque-hover` | `#0b6544` | hover do destaque |
| `--accent-soft` | `--cor-destaque-suave` | `#e9f5ee` | fundo de sucesso |
| `--danger` | `--cor-perigo` | `#c0392f` | erro, ação destrutiva |
| `--danger-soft` | `--cor-perigo-suave` | `#fceeed` | fundo de erro |
| `--warn` | `--cor-alerta` | `#9a6200` | atenção |
| `--warn-soft` | `--cor-alerta-suave` | `#fdf3e0` | fundo de atenção |
| `--info` | `--cor-info` | `#2a56c6` | informação |
| `--info-soft` | `--cor-info-suave` | `#ecf1fc` | fundo de informação |
| `--radius` | `--raio` | `8px` | botão, campo, aviso |
| `--radius-lg` | `--raio-lg` | `12px` | cartão, caixa de resumo |
| (modal) | `--raio-modal` | `14px` | modal |
| `--shadow-pop` | `--sombra-pop` | `0 8px 24px -6px #14141229, 0 0 0 1px #1414120f` | modal, gaveta, menu, toast |
| `--sidebar-w` | `--largura-menu` | `248px` | menu lateral |
| `--row-pad` | `--espaco-linha` | `12px` (compacto: `7px`) | altura da linha da tabela |
| `--mono` | `--fonte-mono` | `ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace` | IDs, código, números de telefone |

Outros valores fixos do protótipo, que também viram token:

- **Fonte:** `Inter Variable, Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif`,
  14px, `line-height` 1.5, `font-feature-settings: "cv11", "ss01"`, auto-hospedada com
  `font-display: swap`. Mono em 12.5px.
- **Tipografia:** título de página 22px peso 650 (`letter-spacing -.02em`); título de
  cartão 14px/600; título de modal 16px/620; valor de métrica 26px/620
  (`letter-spacing -.03em`); rótulo de campo 13px/500; dica 12.5px; cabeçalho de
  tabela 12.5px/500 em `--cor-texto-3`; código do SMS 30px mono/600, `letter-spacing .14em`.
- **Alturas:** botão 34px (sm 28px, lg 40px, ícone 30px); campo 36px (sm 30px);
  cabeçalho fixo 52px.
- **Espaços:** página `28px 28px 64px` (até 900px: `20px 16px 56px`), largura máxima
  1280px; grade com `gap` 16px; cabeçalho de cartão `14px 18px`; corpo de cartão 18px;
  célula de tabela `var(--espaco-linha) 18px`; barra de ferramentas `12px 18px`;
  modal `18px 20px`.
- **Foco:** `outline: 2px solid var(--cor-destaque); outline-offset: 2px`. Campo em
  foco: borda `--cor-destaque` e `box-shadow: 0 0 0 3px #0f7a5224`.
- **Sobreposição:** fundo `#17171661`; menu lateral móvel `#17171659`.
- **Quebras:** 1100px (grade de 4 vira 2), 900px (menu lateral vira gaveta), 600px
  (grades e formulário viram 1 coluna).
- **Botões:** primário escuro (`#171716`, hover `#2c2c2a`); destaque verde
  (`--cor-destaque`); fantasma; perigo (texto `--cor-perigo`, borda `#efc9c5`) e
  perigo sólido.
- **Selos:** neutro, verde, vermelho, âmbar, azul e contorno; 12px/500, raio 99px,
  ponto de 6px opcional, `pulse` para estado em andamento.

Mapeie o shadcn/ui para esses tokens (detalhes de configuração no guia
`../wabazsms-docs/guias/tecnologias/tailwind-shadcn.md`):

```css
/* src/app/estilos/tokens.css (trecho) */
:root {
  --cor-texto: #171716;
  --cor-destaque: #0f7a52;
  /* variáveis do shadcn apontam para os tokens do projeto */
  --background: var(--cor-fundo);
  --foreground: var(--cor-texto);
  --primary: var(--cor-texto);          /* botão primário do protótipo é escuro */
  --primary-foreground: #fff;
  --destructive: var(--cor-perigo);
  --border: var(--cor-borda);
  --input: var(--cor-borda-forte);
  --ring: var(--cor-destaque);
  --radius: 8px;
}
```

## Catálogo de componentes únicos (`src/compartilhado/ui`)

Os componentes do shadcn/ui ficam em `src/compartilhado/ui/base/` e **só** são usados
pelos componentes do projeto abaixo; páginas nunca importam de `base/`.

| Componente | Padrão do protótipo | Responsabilidade |
|---|---|---|
| `Botao` | `.btn` | variantes `primario`, `destaque`, `fantasma`, `perigo`, `perigoSolido`; tamanhos `sm`, `md`, `lg`, `icone`; prop `carregando` |
| `CabecalhoPagina` | `.page-head` | título, descrição e ações da página |
| `CartaoMetrica` | `.stat` | rótulo com ícone, valor, variação opcional |
| `Cartao` | `.card`, `.card-head`, `.card-body` | contêiner com cabeçalho opcional |
| `TabelaDados` | `.table`, `.toolbar`, `.pager` | colunas tipadas, ordenação, paginação, linha clicável, carregando, vazio, densidade compacta |
| `BarraFiltros` | `.toolbar` | busca, filtros e ações; ligada à URL por `useFiltrosUrl` |
| `SeletorDropdown` | `.select`, `.menu` | seleção única ou múltipla, com busca opcional |
| `MenuAcoes` | `.menu` | menu de ações da linha (copiar, cancelar, ver detalhes) |
| `Segmentado` e `Abas` | `.seg`, `.tabs` | alternância entre visões |
| `Modal` | `.overlay`, `.modal` | diálogo com cabeçalho, corpo e rodapé |
| `ConfirmacaoAcao` | `.modal` | confirmação com resumo; obrigatória em ação de dinheiro |
| `Gaveta` | `.drawer` | painel lateral de 440px para detalhe e edição |
| `Aviso` | `.alert` | tons `alerta`, `erro`, `info`, `sucesso`; aceita código de rastreio |
| `Toast` | `.toasts`, `.toast` | `sucesso`, `erro`, `info`; canto inferior direito, 340px |
| `CampoFormulario` | `.field`, `.label`, `.hint`, `.err-text` | rótulo, dica, erro e ligação acessível com o controle |
| `Interruptor`, `Caixa`, `Escolha` | `.toggle`, `.check`, `.choice` | controles de formulário |
| `EstadoVazio` | `.empty` | ícone, título, descrição e ação |
| `Carregando` | `.skeleton`, `.spin` | esqueleto de lista e indicador em linha |
| `SeloStatus` | `.badge` | tom e rótulo; ponto pulsante para "em andamento" |
| `Stepper` | `.wiz` | etapas numeradas: atual, concluída, pendente |
| `LinhaDoTempo` | `.tl` | etapas com horário (RF-PED-11) |
| `CaixaCodigo` | `.code-box` | código recebido em mono grande, com copiar |
| `ResumoValores` | `.summary` | linhas chave e valor e total, para confirmações |
| `BarraSalvar` | `.sticky-save` | "Você tem alterações não salvas." com Descartar e Salvar |

## Regras (faça)

- **Procure antes de criar.** Antes de escrever qualquer elemento visual, liste
  `src/compartilhado/ui` e use o que existe. Se nada atende, evolua o componente ou
  pergunte; nunca crie uma variação local.

- **A tabela é sempre a `TabelaDados`.** Colunas declarativas; filtros, ordenação e
  página vêm da URL; o dado vem do hook gerado.

  ```tsx
  const colunas: ColunaTabela<Pedido>[] = [
    { id: 'criadoEm', titulo: 'Criado em', ordenavel: true, celula: (p) => formatarDataHora(p.criadoEm) },
    { id: 'nivel', titulo: 'Nível', celula: (p) => p.nivel },
    { id: 'status', titulo: 'Status', celula: (p) => <SeloStatusPedido status={p.status} /> },
    { id: 'valor', titulo: 'Valor', alinhamento: 'direita', celula: (p) => formatarDinheiro(p.valorCentavos) },
  ];

  <Cartao>
    <BarraFiltros filtros={filtros} aoMudar={definirFiltros} campos={camposFiltroPedidos} />
    <TabelaDados
      colunas={colunas}
      linhas={data?.itens}
      carregando={isPending}
      paginacao={{ pagina: filtros.pagina, total: data?.total, aoMudar: (pagina) => definirFiltros({ pagina }) }}
      ordenacao={{ valor: filtros.ordem, aoMudar: (ordem) => definirFiltros({ ordem }) }}
      aoClicarLinha={(p) => navegar(`/pedidos/${p.id}`)}
      vazio={<EstadoVazio titulo="Nenhum pedido ainda" acao={<Botao>Comprar número</Botao>} />}
    />
  </Cartao>
  ```

  (Campos como `valorCentavos` e `itens` são ilustrativos; os reais vêm do contrato.)

- **Status por mapa único.** Cada enum de status tem um mapa `valor → { rotulo, tom }`
  em `compartilhado/dominio/`, e o selo de domínio só aplica o mapa ao `SeloStatus`.
  As etapas do pedido são as do RF-PED-11 (criado, número obtido, aguardando código,
  código recebido, concluído, cancelado, expirado); os valores do enum vêm do contrato.

  ```ts
  export const statusPedido = {
    aguardando_codigo: { rotulo: 'Aguardando código', tom: 'alerta', pulsar: true },
    codigo_recebido: { rotulo: 'Código recebido', tom: 'sucesso' },
    expirado: { rotulo: 'Expirado', tom: 'neutro' },
    // ... um item para cada valor do enum; o satisfies acusa o que faltar
  } satisfies Record<StatusPedido, ConfigSelo>; // StatusPedido vem do Orval
  ```

- **Variantes por `cva`, cores por token.** Classe utilitária só com token
  (`bg-destaque`, `text-texto-2`), nunca hex solto.

  ```tsx
  const variantesBotao = cva('inline-flex h-botao items-center gap-2 rounded-padrao ...', {
    variants: {
      variante: { primario: 'bg-texto text-white', destaque: 'bg-destaque text-white hover:bg-destaque-hover' },
    },
    defaultVariants: { variante: 'primario' },
  });
  ```

- **Evolua sem quebrar.** Para atender um caso novo:
  1. Busque todos os usos (`grep -r "TabelaDados" src`).
  2. Adicione prop **opcional**, com padrão que mantém o comportamento atual.
  3. Não mude o significado de prop existente; não renomeie sem migrar todos os usos
     na mesma tarefa.
  4. Atualize o teste `.spec.tsx` do componente cobrindo o caso antigo e o novo.
  5. Se a mudança precisar quebrar usos, pare e pergunte.

  ```tsx
  // certo: nova capacidade opcional
  type PropsTabelaDados<T> = { /* ... */ selecao?: { selecionadas: string[]; aoMudar: (ids: string[]) => void } };
  ```

- **Acessibilidade WCAG 2.2 AA** (RNF-14; obrigatória em compra, recarga e login):
  - `Modal` e `Gaveta` com `role="dialog"`, `aria-modal`, título ligado por
    `aria-labelledby`, foco preso dentro, `Esc` fecha e o foco volta ao gatilho (o
    shadcn/Radix já faz; não substitua por `div`).
  - `Toast` em região `aria-live="polite"` (erros: `assertive`).
  - `CampoFormulario` liga rótulo (`htmlFor`), dica e erro (`aria-describedby`) e
    marca `aria-invalid`.
  - Botão só com ícone tem `aria-label`. Item ativo do menu tem `aria-current="page"`.
  - `Stepper` informa a etapa atual com `aria-current="step"`.
  - Alvos clicáveis com pelo menos 24×24px.
  - Contraste: `--cor-texto-3` (`#8b8a84`) tem 3,46:1 sobre branco e **não** atinge
    4,5:1. Use-o só em texto não essencial e ícones decorativos; informação que o
    usuário precisa ler nesses fluxos usa `--cor-texto-2` (7,5:1) ou mais escuro.
    Mudar o valor do token é decisão do Gabriel: pergunte antes.
  - Estado nunca só por cor: o selo tem texto, o campo com erro tem mensagem.

## Anti-padrões (não faça)

- Recriar na página um padrão que já existe.

  ```tsx
  // errado: tabela feita à mão dentro da página
  <table className="w-full">{pedidos.map((p) => <tr key={p.id}>...</tr>)}</table>
  ```

- Importar componente do shadcn direto na página
  (`import { Dialog } from '@/compartilhado/ui/base/dialog'`).
- Cor, raio ou sombra soltos: `className="bg-[#0f7a52] rounded-[10px]"`.
- Criar `TabelaDados2`, `ModalNovo` ou cópia "só para esta tela".
- Mudar o padrão de uma prop existente para atender uma página e quebrar as outras.
- `div` com `onClick` no lugar de `button`; modal sem foco preso; toast como único
  aviso de erro de formulário.
- Copiar do protótipo telas que o PRD técnico mudou (seção Diferenças em relação ao
  protótipo): seleção de país e modalidade, BM obrigatória na compra, botão de
  aumentar limite e o Gerador de Links (em aberto).

## Referências

- Protótipo: `../wabazsms-docs/prototipo/Ativa · Protótipo de ativação WhatsApp (Copy).html`
  (bloco `<style>`, linha 22)
- Constituição: `.agents/rules/AGENTS.md` (seção 4)
- PRD técnico: `.spec/prd.md` (Diferenças em relação ao protótipo)
- PRD do produto: `../wabazsms-docs/prd.md` (RF-PED-11, RNF-14)
- Guias: `../wabazsms-docs/guias/tecnologias/tailwind-shadcn.md`,
  `../wabazsms-docs/guias/tecnologias/react.md`
- Skills relacionadas: `arquitetura`, `formularios-erros`, `convencoes`
