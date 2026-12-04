---
name: formularios-erros
description: >-
  Padrão de formulários e de exibição de erros no wabazsms-app: esquemas Zod com
  mensagens por campo em pt-BR, ligação com CampoFormulario, Problem Details (RFC 9457)
  da API convertido em ErroApi e exibido de forma amigável com código de rastreio,
  estados de carregamento, prevenção de envio duplo e confirmação obrigatória em ações
  que movimentam dinheiro (compra de número, recarga Pix, publicação de landing).
  Use ao criar ou alterar formulário, validação, mensagem de erro, toast de erro,
  botão de enviar, modal de confirmação ou tela de compra, recarga e publicação.
  Palavras-gatilho: formulário, campo, validação, Zod, mensagem de erro, Problem
  Details, código de rastreio, saldo insuficiente, confirmar compra.
---

# Formulários e erros no wabazsms-app

## Visão geral

O usuário sempre vê mensagem amigável em português, dizendo o que corrigir, com um
código de rastreio quando houver; o detalhe técnico fica no log da API (RNF-11,
ADR-017). A validação no front é conveniência para o usuário errar menos; quem decide
é a API.

**Biblioteca de formulário:** a recomendação é React Hook Form com o resolver de Zod.
Confirme no guia `../wabazsms-docs/guias/tecnologias/react.md` (ainda em escrita) e
na spec de fundação; se o projeto já usa outra, siga o que existe.

## Regras (faça)

- **Esquema Zod em `esquemas/`, mensagem por campo.** Parta do esquema gerado pelo
  Orval quando houver (ADR-010) e acrescente as mensagens em português. Sintaxe de
  mensagem conforme a versão do Zod no guia
  `../wabazsms-docs/guias/tecnologias/zod.md`.

  ```ts
  // src/funcionalidades/acesso/esquemas/esquema-cadastro.ts
  export const esquemaCadastro = z.object({
    nome: z.string().trim().min(1, 'Informe seu nome.'),
    email: z.string().trim().email('Informe um e-mail válido, como nome@empresa.com.br.'),
    senha: z.string().min(1, 'Crie uma senha.'), // regra de força vem da API/spec, não invente
    documento: z.string().refine(documentoValido, 'Confira o CPF ou CNPJ: os dígitos não batem.'),
  });
  ```

  `documentoValido` (dígitos verificadores, RF-AUT-02) mora em
  `compartilhado/utilitarios/documento.ts`, com teste.

- **Limites de negócio não são números soltos.** Se o esquema gerado já traz o
  limite, use-o. Se não, uma constante nomeada citando o requisito, e a API continua
  sendo a autoridade.

  ```ts
  // RF-CAR-02: recarga entre R$ 10,00 e R$ 2.000,00
  export const RECARGA_MINIMA_CENTAVOS = 1_000;
  export const RECARGA_MAXIMA_CENTAVOS = 200_000;
  ```

- **Campo sempre pelo `CampoFormulario`.** Ele liga rótulo, dica, erro e
  `aria-invalid`. Valide ao sair do campo e ao enviar, não a cada tecla.

  ```tsx
  <CampoFormulario rotulo="E-mail" erro={errors.email?.message}>
    <Entrada type="email" autoComplete="email" {...register('email')} />
  </CampoFormulario>
  ```

- **Erro da API vira `ErroApi` num lugar só.** O `cliente-http.ts` lê o Problem
  Details e lança um erro tipado; nenhuma tela lê `response.json()` de erro. Os nomes
  dos campos de extensão (código estável, código de rastreio, erros por campo) vêm do
  contrato da API; os abaixo são ilustrativos. Não presuma: confira o OpenAPI gerado.

  ```ts
  // src/compartilhado/api/erro-api.ts
  export class ErroApi extends Error {
    constructor(
      readonly status: number,
      readonly codigo: string | undefined,          // código de erro estável
      readonly mensagem: string,                     // texto amigável vindo da API
      readonly codigoRastreio: string | undefined,
      readonly camposComErro: Record<string, string> = {},
    ) { super(mensagem); }
  }
  ```

- **Erros por campo voltam para o campo.** Se a API devolver erros por campo,
  aplique-os com `setError`; o restante aparece num `Aviso` no topo do formulário.

  ```ts
  function aplicarErroApi(erro: unknown, setError: UseFormSetError<FieldValues>) {
    if (!(erro instanceof ErroApi)) return;
    for (const [campo, mensagem] of Object.entries(erro.camposComErro)) {
      setError(campo, { type: 'api', message: mensagem });
    }
  }
  ```

- **Mensagem geral com código de rastreio.** O `Aviso` de erro mostra a mensagem da
  API e, quando houver, "Código de rastreio: X" com botão de copiar, para o usuário
  informar ao suporte.

  ```tsx
  {erroGeral && (
    <Aviso tom="erro" codigoRastreio={erroGeral.codigoRastreio}>{erroGeral.mensagem}</Aviso>
  )}
  ```

  Sem resposta da API (rede caiu): "Não foi possível conectar. Verifique sua internet e
  tente de novo." Resposta sem Problem Details (5xx de proxy): "Algo deu errado do
  nosso lado. Tente de novo em instantes." Esses dois textos ficam em
  `compartilhado/api/mensagens-padrao.ts`.

- **Tratamento por status, sempre amigável:**

  | Status | O que a tela faz |
  |---|---|
  | 400/422 | erros nos campos + `Aviso` |
  | 401 | tratado globalmente (skill `seguranca`) |
  | 403 | `Aviso` com a mensagem da API; usuário continua logado |
  | 404 | `EstadoVazio` "não encontrado" com caminho de volta |
  | 409 | `Aviso` com a mensagem da API (conflito de estado) |
  | 429 | "Muitas tentativas. Aguarde um pouco e tente de novo." (skill `consumo-api`) |
  | 5xx | mensagem padrão + código de rastreio |

- **Carregamento e envio duplo.** O botão de envio usa `carregando` (desabilita e
  mostra o indicador) enquanto a mutação está pendente; o formulário inteiro fica
  somente leitura. Listas usam `Carregando` em esqueleto, não um spinner de página
  inteira.

  ```tsx
  <Botao type="submit" variante="destaque" carregando={criar.isPending}>Comprar número</Botao>
  ```

- **Ação de dinheiro passa por `ConfirmacaoAcao`.** Compra de número, recarga e
  publicação de landing mostram um `ResumoValores` antes de enviar, e a
  `Idempotency-Key` é gerada ao abrir a confirmação (skill `consumo-api`). O que cada
  confirmação deve conter, segundo o PRD:

  | Ação | Conteúdo obrigatório |
  |---|---|
  | Comprar número | nível, preço (RF-PED-02), a regra de que código entregue é venda concluída mesmo se a Meta recusar ou banir o número (RF-PED-07 e RF-PED-08) |
  | Recarga Pix | valor; antes da primeira recarga, aceite dos Termos que informam que o saldo não expira e não é devolvido em dinheiro (RF-CAR-07) |
  | Publicar landing | prazo e valor (24 h R$ 15,00, 48 h R$ 20,00, 72 h R$ 25,00, RF-LP-02) e o aviso de que a landing não garante aprovação pela Meta (RF-LP-08) |

  Valores exibidos vêm da API; os do PRD acima servem para conferir a tela.

  ```tsx
  <ConfirmacaoAcao
    titulo="Confirmar compra"
    resumo={[{ rotulo: 'Nível', valor: 'Silver' }, { rotulo: 'Total', valor: formatarDinheiro(preco), total: true }]}
    aviso={<Aviso tom="alerta">{textoRegraCodigoEntregue}</Aviso>}
    rotuloConfirmar="Comprar número"
    carregando={criar.isPending}
    aoConfirmar={() => criar.mutate({ data: { nivel }, chaveIdempotencia })}
  />
  ```

- **Saldo insuficiente (RF-CAR-08)** mostra quanto falta recarregar, com o valor
  vindo da API, e oferece o atalho para a recarga, em vez de só "erro".

- **Sucesso com toast curto.** "Recarga criada", "Convite enviado". Erro de
  formulário nunca é só toast: fica no formulário.

- **Alterações não salvas** em configurações usam a `BarraSalvar` ("Você tem
  alterações não salvas.", Descartar e Salvar), como no protótipo.

## Anti-padrões (não faça)

- Mostrar detalhe técnico ao usuário.

  ```tsx
  // errado
  toast.error(`Erro ${erro.status}: ${erro.stack}`);
  <p>{JSON.stringify(problemDetails)}</p>
  ```

- Inventar regra de validação que o PRD não tem (tamanho mínimo de senha, formato de
  nome de exibição, máximo de caracteres). Pergunte ou use a do contrato.
- `catch` que engole o erro (`catch {}`) ou que troca a mensagem da API por "Erro
  desconhecido".
- Enviar compra, recarga ou publicação direto no clique, sem `ConfirmacaoAcao`.
- Gerar nova `Idempotency-Key` a cada clique em "Tentar de novo" da mesma intenção.
- Esconder o código de rastreio, ou mostrá-lo sem forma de copiar.
- Texto de erro em inglês ou genérico demais ("Inválido"). Diga o que corrigir.

## Pontos em aberto que afetam formulários

- Preço de cada nível: `[NECESSITA CLARIFICAÇÃO: preço de venda de cada nível — Gabriel e Miguel]`.
  A tela exibe o que a API devolver; não fixe valores.
- Novo SMS no mesmo número: `[NECESSITA CLARIFICAÇÃO: o novo SMS é gratuito ou cobrado?]`.
  Se for cobrado, exige confirmação de dinheiro: pergunte antes de implementar.
- PIN da WABA (RF-META-06) e renovação da landing (RF-LP-09) estão em aberto.

## Referências

- Constituição: `.agents/rules/AGENTS.md` (seção 10)
- PRD do produto: `../wabazsms-docs/prd.md` (RF-AUT-02, RF-CAR-02, RF-CAR-07,
  RF-CAR-08, RF-PED-02, RF-PED-07, RF-PED-08, RF-LP-02, RF-LP-08, RNF-11, ADR-017)
- Guias: `../wabazsms-docs/guias/tecnologias/zod.md`,
  `../wabazsms-docs/guias/tecnologias/react.md`,
  `../wabazsms-docs/guias/tecnologias/orval.md`
- Skills relacionadas: `componentes-design`, `consumo-api`, `seguranca`
