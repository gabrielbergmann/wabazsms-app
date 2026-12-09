import { useState } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EntradaDinheiro } from '@/compartilhado/ui/entrada-dinheiro';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { erroDoValor, esquemaPreco } from '../esquemas/valores';

/** Preço recusado pela API: o `detail` vai para o campo (RF18). */
export const CODIGO_PRECO_INVALIDO = 'PLATAFORMA_PRECO_INVALIDO';

export const ROTULO_PRECO_PADRAO = 'Preço padrão';

function erroDoPrecoNaApi(erro: unknown): string | undefined {
  if (!(erro instanceof ErroApi)) return undefined;
  if (erro.codigo === CODIGO_PRECO_INVALIDO) return erro.detail;
  return erro.errosPorCampo.precoCentavos;
}

export interface ItemPreco {
  /** Chave da linha e do caminho da rota (nível ou prazo). */
  chave: string;
  rotulo: string;
  /** `null` no nível sem preço próprio ("Preço padrão"). */
  precoCentavos: number | null;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

type Pendente =
  { tipo: 'salvar'; item: ItemPreco; novo: number } | { tipo: 'remover'; item: ItemPreco };

export interface PropsTabelaPrecos {
  rotulo: string;
  /** Rótulo da coluna do item ("Nível", "Prazo"). */
  tituloItem: string;
  itens: readonly ItemPreco[] | undefined;
  carregando: boolean;
  /** Pode editar (`plataforma:configurar`, RF04). */
  editavel: boolean;
  enviando: boolean;
  aoSalvar: (item: ItemPreco, precoCentavos: number) => Promise<unknown>;
  /** "Voltar ao preço padrão" (só preços de nível). */
  aoRemover?: (item: ItemPreco) => Promise<unknown>;
}

/**
 * Preços editáveis linha a linha (fluxo 3, RF15, RF16, RF18): "Editar" vira `EntradaDinheiro`
 * com "Salvar"; salvar e voltar ao padrão passam pela `ConfirmacaoAcao` com o valor atual e o
 * novo (ADR-008).
 */
export function TabelaPrecos({
  rotulo,
  tituloItem,
  itens,
  carregando,
  editavel,
  enviando,
  aoSalvar,
  aoRemover,
}: PropsTabelaPrecos) {
  const [editando, definirEditando] = useState<string | null>(null);
  const [valor, definirValor] = useState<number | null>(null);
  const [erroCampo, definirErroCampo] = useState<string | undefined>(undefined);
  const [erroGeral, definirErroGeral] = useState<unknown>(null);
  const [pendente, definirPendente] = useState<Pendente | null>(null);

  function editar(item: ItemPreco) {
    definirEditando(item.chave);
    definirValor(item.precoCentavos);
    definirErroCampo(undefined);
    definirErroGeral(null);
  }

  function cancelar() {
    definirEditando(null);
    definirErroCampo(undefined);
  }

  function pedirSalvar(item: ItemPreco) {
    const erro = erroDoValor(esquemaPreco, valor);
    definirErroCampo(erro);
    if (erro !== undefined || valor === null) return;
    definirPendente({ tipo: 'salvar', item, novo: valor });
  }

  async function confirmar() {
    if (pendente === null) return;
    try {
      if (pendente.tipo === 'salvar') await aoSalvar(pendente.item, pendente.novo);
      else await aoRemover?.(pendente.item);
      definirEditando(null);
    } catch (erro) {
      const noCampo = pendente.tipo === 'salvar' ? erroDoPrecoNaApi(erro) : undefined;
      if (noCampo === undefined) definirErroGeral(erro);
      definirErroCampo(noCampo);
    } finally {
      definirPendente(null);
    }
  }

  const colunas: ColunaTabela<ItemPreco>[] = [
    { id: 'item', titulo: tituloItem, celula: (item) => item.rotulo },
    {
      id: 'preco',
      titulo: 'Preço',
      celula: (item) =>
        editando === item.chave ? (
          <CampoFormulario
            rotulo={<span className="sr-only">Novo preço de {item.rotulo}</span>}
            dica="Em reais."
            erro={erroCampo}
            className="w-[180px] gap-1"
          >
            <EntradaDinheiro
              tamanho="sm"
              valorCentavos={valor}
              aoMudar={(centavos) => {
                definirValor(centavos);
                definirErroCampo(undefined);
              }}
            />
          </CampoFormulario>
        ) : item.precoCentavos === null ? (
          <span className="text-texto-2">{ROTULO_PRECO_PADRAO}</span>
        ) : (
          <span className="num">{formatarDinheiro(item.precoCentavos)}</span>
        ),
    },
    {
      id: 'alterado',
      titulo: 'Alterado',
      ocultarNoCelular: true,
      celula: (item) =>
        item.atualizadoEm === null ? (
          '—'
        ) : (
          <div className="flex flex-col">
            <span>{formatarDataHora(item.atualizadoEm)}</span>
            {item.atualizadoPor !== null && (
              <span className="font-mono text-[12px] text-texto-2">por {item.atualizadoPor}</span>
            )}
          </div>
        ),
    },
    ...(editavel
      ? [
          {
            id: 'acoes',
            titulo: <span className="sr-only">Ações</span>,
            alinhamento: 'direita' as const,
            celula: (item: ItemPreco) =>
              editando === item.chave ? (
                <div className="flex justify-end gap-1.5">
                  <Botao tamanho="sm" onClick={cancelar}>
                    Cancelar
                  </Botao>
                  <Botao
                    tamanho="sm"
                    variante="primario"
                    onClick={() => {
                      pedirSalvar(item);
                    }}
                  >
                    Salvar
                  </Botao>
                </div>
              ) : (
                <div className="flex justify-end gap-1.5">
                  {aoRemover !== undefined && item.precoCentavos !== null && (
                    <Botao
                      tamanho="sm"
                      variante="fantasma"
                      onClick={() => {
                        definirErroGeral(null);
                        definirPendente({ tipo: 'remover', item });
                      }}
                    >
                      Voltar ao preço padrão
                    </Botao>
                  )}
                  <Botao
                    tamanho="sm"
                    aria-label={`Editar preço de ${item.rotulo}`}
                    onClick={() => {
                      editar(item);
                    }}
                  >
                    Editar
                  </Botao>
                </div>
              ),
          },
        ]
      : []),
  ];

  const atual = pendente?.item.precoCentavos ?? null;

  return (
    <>
      {erroGeral !== null && (
        <div className="px-[18px] pt-[18px]">
          <AvisoErroApi erro={erroGeral} />
        </div>
      )}
      <TabelaDados
        rotulo={rotulo}
        colunas={colunas}
        linhas={itens}
        chaveLinha={(item) => item.chave}
        carregando={carregando}
      />
      <ConfirmacaoAcao
        aberto={pendente !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) definirPendente(null);
        }}
        titulo={pendente?.tipo === 'remover' ? 'Voltar ao preço padrão' : 'Confirmar novo preço'}
        descricao="O preço vale na hora para os pedidos novos de todos os clientes."
        rotuloConfirmar={pendente?.tipo === 'remover' ? 'Voltar ao padrão' : 'Salvar preço'}
        variante="destaque"
        carregando={enviando}
        aoConfirmar={() => void confirmar()}
      >
        <ResumoValores
          linhas={[
            { rotulo: tituloItem, valor: pendente?.item.rotulo ?? '' },
            {
              rotulo: 'Preço atual',
              valor: atual === null ? ROTULO_PRECO_PADRAO : formatarDinheiro(atual),
            },
          ]}
          total={{
            rotulo: 'Novo preço',
            valor:
              pendente?.tipo === 'salvar' ? formatarDinheiro(pendente.novo) : ROTULO_PRECO_PADRAO,
          }}
        />
      </ConfirmacaoAcao>
    </>
  );
}
