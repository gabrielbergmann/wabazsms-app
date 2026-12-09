import { useQueryClient } from '@tanstack/react-query';
import {
  getListarPrecosLandingPlataformaQueryKey,
  getListarPrecosNiveisPlataformaQueryKey,
  useDefinirPrecoLandingPlataforma,
  useDefinirPrecoNivelPlataforma,
  useListarPrecosLandingPlataforma,
  useListarPrecosNiveisPlataforma,
  useRemoverPrecoNivelPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { PrecoNivelPlataforma } from '@/compartilhado/api/gerado/modelos';
import { NIVEIS, nivel as configNivel } from '@/compartilhado/dominio/nivel';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { exibirToast } from '@/compartilhado/ui/toast';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import { CartaoCotacao } from '../componentes/cartao-cotacao';
import { TabelaPrecos, type ItemPreco } from '../componentes/tabela-precos';
import { usePermissaoPlataforma } from '../hooks/use-permissao-plataforma';

const OPCOES_ERRO = { mutation: { meta: { erroTratadoNaTela: true } } };

function ehNivel(valor: string): valor is PrecoNivelPlataforma['nivel'] {
  return (NIVEIS as readonly string[]).includes(valor);
}

/** Preços por nível (RF15, RF16): "Preço padrão" quando o nível não tem preço próprio. */
function CartaoPrecosNiveis({ editavel }: { editavel: boolean }) {
  const queryClient = useQueryClient();
  const lista = useListarPrecosNiveisPlataforma({ query: { meta: { erroTratadoNaTela: true } } });
  const definir = useDefinirPrecoNivelPlataforma(OPCOES_ERRO);
  const remover = useRemoverPrecoNivelPlataforma(OPCOES_ERRO);

  async function depois(titulo: string) {
    exibirToast({ tom: 'sucesso', titulo });
    await queryClient.invalidateQueries({ queryKey: getListarPrecosNiveisPlataformaQueryKey() });
  }

  const itens = lista.data?.itens.map((item): ItemPreco => ({
    chave: item.nivel,
    rotulo: configNivel[item.nivel].rotulo,
    precoCentavos: item.precoCentavos,
    atualizadoEm: item.atualizadoEm,
    atualizadoPor: item.atualizadoPor,
  }));

  return (
    <Cartao titulo="Preço por nível" preenchido={false}>
      {lista.isError ? (
        <div className="p-[18px]">
          <AvisoErroPlataforma erro={lista.error} />
        </div>
      ) : (
        <TabelaPrecos
          rotulo="Preços por nível"
          tituloItem="Nível"
          itens={itens}
          carregando={lista.isPending}
          editavel={editavel}
          enviando={definir.isPending || remover.isPending}
          aoSalvar={async (item, precoCentavos) => {
            if (!ehNivel(item.chave)) return;
            await definir.mutateAsync({ nivel: item.chave, data: { precoCentavos } });
            await depois('Preço do nível salvo');
          }}
          aoRemover={async (item) => {
            if (!ehNivel(item.chave)) return;
            await remover.mutateAsync({ nivel: item.chave });
            await depois('O nível voltou ao preço padrão');
          }}
        />
      )}
    </Cartao>
  );
}

/** Preços da landing por prazo (RF15, RF16). */
function CartaoPrecosLanding({ editavel }: { editavel: boolean }) {
  const queryClient = useQueryClient();
  const lista = useListarPrecosLandingPlataforma({ query: { meta: { erroTratadoNaTela: true } } });
  const definir = useDefinirPrecoLandingPlataforma(OPCOES_ERRO);

  const itens = lista.data?.itens.map((item): ItemPreco => ({
    chave: String(item.prazoHoras),
    rotulo: `${item.prazoHoras} horas`,
    precoCentavos: item.precoCentavos,
    atualizadoEm: item.atualizadoEm,
    atualizadoPor: item.atualizadoPor,
  }));

  return (
    <Cartao titulo="Preço da landing por prazo" preenchido={false}>
      {lista.isError ? (
        <div className="p-[18px]">
          <AvisoErroPlataforma erro={lista.error} />
        </div>
      ) : (
        <TabelaPrecos
          rotulo="Preços da landing por prazo"
          tituloItem="Prazo"
          itens={itens}
          carregando={lista.isPending}
          editavel={editavel}
          enviando={definir.isPending}
          aoSalvar={async (item, precoCentavos) => {
            await definir.mutateAsync({ prazoHoras: Number(item.chave), data: { precoCentavos } });
            exibirToast({ tom: 'sucesso', titulo: 'Preço da landing salvo' });
            await queryClient.invalidateQueries({
              queryKey: getListarPrecosLandingPlataformaQueryKey(),
            });
          }}
        />
      )}
    </Cartao>
  );
}

/** `/plataforma/precos` (RF15 a RF18): três cartões, preços por nível, da landing e cotação. */
export function PaginaPrecos() {
  const { configurar } = usePermissaoPlataforma();
  return (
    <>
      <CabecalhoPagina
        titulo="Preços e cotação"
        descricao="Preço de venda de cada nível, da landing por prazo e a cotação do dólar."
      />
      <div className="flex flex-col gap-4">
        <CartaoPrecosNiveis editavel={configurar} />
        <CartaoPrecosLanding editavel={configurar} />
        <CartaoCotacao editavel={configurar} />
      </div>
    </>
  );
}
