import { Building2, CircleCheck, Hash, MessagesSquare } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import {
  useListarBmsMeta,
  useObterConfiguracaoMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { SeletorDropdown } from '@/compartilhado/ui/seletor-dropdown';
import { AvisoMetaDesativada } from '../componentes/aviso-meta-desativada';
import { nomeDaBm } from '../componentes/cartao-bm';
import { TabelaWabas } from '../componentes/tabela-wabas';
import { rotuloLimite } from '../dominio/rotulos-meta';
import { esquemaFiltrosBms } from '../esquemas/filtros-bms';
import { useWabasDasBms } from '../hooks/use-wabas-das-bms';

const linkContasMeta = (
  <Link to="/integracoes/contas-meta" className={classesBotao({ variante: 'secundario' })}>
    Contas Meta
  </Link>
);

/**
 * `/integracoes/bms` (RF13, ADR-004): visão consolidada das BMs e WABAs, montada no cliente a
 * partir do detalhe de cada BM, com filtros de BM e de limite na URL.
 */
export function PaginaBms() {
  const navegar = useNavigate();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosBms);
  const configuracao = useObterConfiguracaoMeta({ query: { meta: { erroTratadoNaTela: true } } });
  const habilitado = configuracao.data?.habilitado === true;
  const bms = useListarBmsMeta({
    query: { enabled: habilitado, meta: { erroTratadoNaTela: true } },
  });
  const listaBms = bms.data?.itens;
  const { linhas, carregando, erro } = useWabasDasBms(listaBms);

  const cabecalho = (
    <CabecalhoPagina
      titulo="Gestão de BMs"
      descricao="Visão consolidada dos Business Managers, WABAs e limites de disparo da API oficial da Meta."
      acoes={linkContasMeta}
    />
  );

  if (configuracao.isPending || (habilitado && bms.isPending)) {
    return (
      <>
        {cabecalho}
        <Cartao>
          <Esqueleto linhas={5} rotulo="Carregando as BMs" />
        </Cartao>
      </>
    );
  }

  if (!habilitado || listaBms === undefined) {
    return (
      <>
        {cabecalho}
        {configuracao.isError || bms.isError ? (
          <AvisoErroApi erro={configuracao.error ?? bms.error} />
        ) : (
          <AvisoMetaDesativada />
        )}
      </>
    );
  }

  const limites = [
    ...new Set(linhas.map(({ waba }) => waba.limiteMensagens).filter((valor) => valor !== null)),
  ];
  const filtradas = linhas.filter(
    ({ bm, waba }) =>
      (filtros.bm === '' || bm.id === filtros.bm) &&
      (filtros.limite === '' || waba.limiteMensagens === filtros.limite),
  );
  const exigemReautorizacao = listaBms.filter((bm) => bm.status === 'EXIGE_REAUTORIZACAO').length;
  const disponiveis = linhas.filter(({ waba }) => waba.disponivelParaAtivacao).length;
  const totalNumeros = linhas.reduce((total, { numeros }) => total + (numeros ?? 0), 0);

  return (
    <>
      {cabecalho}
      <div className="mb-4 grid grid-cols-4 gap-4 max-[1101px]:grid-cols-2 max-[601px]:grid-cols-1">
        <CartaoMetrica
          rotulo="BMs conectadas"
          icone={<Building2 aria-hidden="true" />}
          valor={listaBms.length}
          detalhe={
            exigemReautorizacao === 0
              ? 'Todas autorizadas'
              : `${String(exigemReautorizacao)} exige${exigemReautorizacao === 1 ? '' : 'm'} reautorização`
          }
        />
        <CartaoMetrica
          rotulo="WABAs"
          icone={<MessagesSquare aria-hidden="true" />}
          valor={linhas.length}
        />
        <CartaoMetrica
          rotulo="Disponíveis para ativação"
          icone={<CircleCheck aria-hidden="true" />}
          valor={disponiveis}
        />
        <CartaoMetrica rotulo="Números" icone={<Hash aria-hidden="true" />} valor={totalNumeros} />
      </div>
      {erro !== null && (
        <div className="mb-4">
          <AvisoErroApi erro={erro} />
        </div>
      )}
      <Cartao preenchido={false}>
        <BarraFiltros>
          <SeletorDropdown
            rotulo="BM"
            textoTodos="Todas as BMs"
            opcoes={listaBms.map((bm) => ({ valor: bm.id, rotulo: nomeDaBm(bm) }))}
            valor={filtros.bm}
            aoMudar={(bm) => {
              definirFiltros({ bm });
            }}
          />
          <SeletorDropdown
            rotulo="Limite"
            textoTodos="Todos os limites"
            opcoes={limites.map((limite) => ({ valor: limite, rotulo: rotuloLimite(limite) }))}
            valor={filtros.limite}
            aoMudar={(limite) => {
              definirFiltros({ limite });
            }}
          />
        </BarraFiltros>
        <TabelaWabas
          linhas={carregando ? undefined : filtradas}
          carregando={carregando}
          aoClicarLinha={({ bm }) => {
            void navegar(`/integracoes/bms/${bm.id}`);
          }}
          vazio={
            listaBms.length === 0 ? (
              <EstadoVazio
                icone={<Building2 size={18} />}
                titulo="Nenhuma conta conectada"
                descricao="Conecte a conta Meta da empresa em Contas Meta."
                acao={linkContasMeta}
              />
            ) : (
              <EstadoVazio
                icone={<MessagesSquare size={18} />}
                titulo="Nenhuma WABA encontrada"
                descricao="Nenhuma WABA combina com os filtros escolhidos."
              />
            )
          }
        />
      </Cartao>
    </>
  );
}
