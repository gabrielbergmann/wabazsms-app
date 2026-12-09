import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  getListarLandingsPlataformaQueryKey,
  getObterLandingPlataformaQueryKey,
  useObterLandingPlataforma,
  useRetirarLandingPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { LandingPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { urlExternaSegura } from '@/compartilhado/utilitarios/caminho-seguro';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { BlocoJson } from '../componentes/bloco-json';
import { DetalheIndisponivel, LinkVoltar } from '../componentes/estado-nao-encontrado';
import { ModalMotivo } from '../componentes/modal-motivo';
import { SeloStatusLanding } from '@/compartilhado/ui/selo-status-landing';
import { usePermissaoPlataforma } from '../hooks/use-permissao-plataforma';

type Publicacao = LandingPlataformaDetalhe['publicacoes'][number];

/** Já retirada ou apagada: não há o que retirar (a API decide os demais casos). */
const STATUS_FINAIS: readonly string[] = ['RETIRADA', 'APAGADA'];

const COLUNAS_PUBLICACOES: ColunaTabela<Publicacao>[] = [
  { id: 'criadoEm', titulo: 'Data', celula: (p) => formatarDataHora(p.criadoEm) },
  { id: 'tipo', titulo: 'Tipo', celula: (p) => p.tipo },
  { id: 'prazo', titulo: 'Prazo', celula: (p) => `${p.prazoHoras} horas` },
  {
    id: 'preco',
    titulo: 'Preço',
    alinhamento: 'direita',
    celula: (p) => <span className="num">{formatarDinheiro(p.precoCentavos)}</span>,
  },
  { id: 'vence', titulo: 'Vence em', celula: (p) => formatarDataHora(p.venceEmDepois) },
];

function Endereco({ url }: { url: string | null }) {
  const segura = urlExternaSegura(url);
  if (segura === null) return <span>{url ?? '—'}</span>;
  return (
    <a
      href={segura}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-medium underline"
    >
      {segura}
      <ExternalLink aria-hidden="true" size={13} />
    </a>
  );
}

/**
 * `/plataforma/landings/:idLanding` (RF31, RF32): conteúdo, publicações e endereço; o Super
 * Admin (`plataforma:moderar`) retira do ar com motivo.
 */
export function PaginaLanding() {
  const { idLanding = '' } = useParams();
  const queryClient = useQueryClient();
  const { moderar } = usePermissaoPlataforma();
  const [retirando, definirRetirando] = useState(false);
  const detalhe = useObterLandingPlataforma(idLanding, {
    query: { meta: { erroTratadoNaTela: true }, retry: false },
  });
  const retirar = useRetirarLandingPlataforma({ mutation: { meta: { erroTratadoNaTela: true } } });

  if (detalhe.data === undefined) {
    return (
      <DetalheIndisponivel
        titulo="Landing"
        voltarPara="/plataforma/landings"
        rotuloVoltar="Voltar para landings"
        carregando={detalhe.isPending}
        erro={detalhe.error}
      />
    );
  }

  const landing = detalhe.data;
  const podeRetirar = moderar && !STATUS_FINAIS.includes(landing.status);

  return (
    <>
      <CabecalhoPagina
        titulo={landing.nome}
        descricao={<SeloStatusLanding status={landing.status} />}
        acoes={
          <>
            <LinkVoltar para="/plataforma/landings" />
            {podeRetirar && (
              <Botao
                variante="perigo"
                onClick={() => {
                  definirRetirando(true);
                }}
              >
                Retirar do ar
              </Botao>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        <Cartao titulo="Dados da landing">
          <ListaChaveValor
            itens={[
              { chave: 'Endereço', valor: <Endereco url={landing.url} /> },
              { chave: 'Slug', valor: landing.slug ?? '—' },
              {
                chave: 'Organização',
                valor: (
                  <Link
                    to={`/plataforma/organizacoes/${landing.organizacaoId}`}
                    className="font-mono text-[12.5px] underline"
                  >
                    {landing.organizacaoId}
                  </Link>
                ),
              },
              {
                chave: 'Publicada pela primeira vez',
                valor:
                  landing.publicadaPrimeiraVezEm === null
                    ? '—'
                    : formatarDataHora(landing.publicadaPrimeiraVezEm),
              },
              {
                chave: 'Vence em',
                valor: landing.venceEm === null ? '—' : formatarDataHora(landing.venceEm),
              },
              ...(landing.retiradaEm !== null
                ? [{ chave: 'Retirada em', valor: formatarDataHora(landing.retiradaEm) }]
                : []),
              ...(landing.retiradaMotivo !== null
                ? [{ chave: 'Motivo da retirada', valor: landing.retiradaMotivo }]
                : []),
              { chave: 'Criada em', valor: formatarDataHora(landing.criadoEm) },
              { chave: 'Atualizada em', valor: formatarDataHora(landing.atualizadoEm) },
            ]}
          />
        </Cartao>
        <Cartao titulo="Publicações" preenchido={false}>
          <TabelaDados
            rotulo="Publicações da landing"
            colunas={COLUNAS_PUBLICACOES}
            linhas={landing.publicacoes}
            chaveLinha={(p) => p.id}
          />
        </Cartao>
        <Cartao titulo="Conteúdo">
          <BlocoJson titulo="Conteúdo" valor={landing.conteudo} />
        </Cartao>
      </div>
      {podeRetirar && (
        <ModalMotivo
          aberto={retirando}
          aoFechar={() => {
            definirRetirando(false);
          }}
          titulo="Retirar landing do ar"
          descricao="O endereço deixa de abrir a página. A organização vê o motivo."
          tituloConfirmacao="Confirmar retirada"
          descricaoConfirmacao={`Retirar ${landing.nome} do ar?`}
          rotuloConfirmar="Retirar do ar"
          enviando={retirar.isPending}
          aoConfirmar={async (motivo) => {
            const atualizada = await retirar.mutateAsync({ id: landing.id, data: { motivo } });
            queryClient.setQueryData(getObterLandingPlataformaQueryKey(landing.id), atualizada);
            void queryClient.invalidateQueries({ queryKey: getListarLandingsPlataformaQueryKey() });
            exibirToast({ tom: 'sucesso', titulo: 'Landing retirada do ar' });
          }}
        />
      )}
    </>
  );
}
