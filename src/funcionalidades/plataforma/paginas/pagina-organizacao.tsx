import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  getObterOrganizacaoPlataformaQueryKey,
  useBloquearOrganizacaoPlataforma,
  useDesbloquearOrganizacaoPlataforma,
  useObterOrganizacaoPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { OrganizacaoPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import { statusOrganizacao } from '@/compartilhado/dominio/organizacao';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { Abas } from '@/compartilhado/ui/abas';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { CartaoMetrica } from '@/compartilhado/ui/cartao-metrica';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { formatarQuantidade } from '@/compartilhado/utilitarios/numeros';
import { DetalheIndisponivel, LinkVoltar } from '../componentes/estado-nao-encontrado';
import { ExtratoOrganizacao } from '../componentes/extrato-organizacao';
import { ModalAjusteSaldo } from '../componentes/modal-ajuste-saldo';
import { ModalMotivo } from '../componentes/modal-motivo';
import { rotuloPerfilMembro, SeloStatusMembro } from '../componentes/selo-membro';
import { esquemaFiltrosOrganizacao } from '../esquemas/filtros';
import { usePermissaoPlataforma } from '../hooks/use-permissao-plataforma';

type Membro = OrganizacaoPlataformaDetalhe['membros'][number];

const COLUNAS_MEMBROS: ColunaTabela<Membro>[] = [
  {
    id: 'nome',
    titulo: 'Membro',
    celula: (m) => (
      <Link to={`/plataforma/usuarios/${m.usuarioId}`} className="flex flex-col">
        <span className="font-medium underline">{m.nome}</span>
        <span className="text-[12.5px] text-texto-2">{m.email}</span>
      </Link>
    ),
  },
  { id: 'perfil', titulo: 'Perfil', celula: (m) => rotuloPerfilMembro(m.perfil) },
  { id: 'status', titulo: 'Status', celula: (m) => <SeloStatusMembro status={m.status} /> },
  {
    id: 'ultimoAcesso',
    titulo: 'Último acesso',
    ocultarNoCelular: true,
    celula: (m) => (m.ultimoAcessoEm === null ? '—' : formatarDataHora(m.ultimoAcessoEm)),
  },
];

/** Atalhos para as listas globais filtradas pela organização (RF20). */
function Atalhos({ idOrganizacao }: { idOrganizacao: string }) {
  const filtro = `?organizacaoId=${idOrganizacao}`;
  return (
    <div className="flex flex-wrap gap-2">
      <Link to={`/plataforma/pedidos${filtro}`} className={classesBotao({ tamanho: 'sm' })}>
        Pedidos da organização
      </Link>
      <Link to={`/plataforma/recargas${filtro}`} className={classesBotao({ tamanho: 'sm' })}>
        Recargas da organização
      </Link>
      <Link to={`/plataforma/landings${filtro}`} className={classesBotao({ tamanho: 'sm' })}>
        Landings da organização
      </Link>
    </div>
  );
}

function Dados({ organizacao }: { organizacao: OrganizacaoPlataformaDetalhe }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CartaoMetrica
          rotulo="Saldo disponível"
          valor={formatarDinheiro(organizacao.saldo.disponivelCentavos)}
        />
        <CartaoMetrica
          rotulo="Saldo reservado"
          valor={formatarDinheiro(organizacao.saldo.reservadoCentavos)}
        />
      </div>
      <Cartao titulo="Dados da organização" acoes={<Atalhos idOrganizacao={organizacao.id} />}>
        <ListaChaveValor
          itens={[
            {
              chave: 'Documento',
              valor: `${organizacao.documento.tipo} ${organizacao.documento.numero}`,
            },
            { chave: 'E-mail de contato', valor: organizacao.emailContato },
            { chave: 'Telefone', valor: organizacao.telefone ?? '—' },
            {
              chave: 'Status',
              valor: (
                <SeloStatus tom={statusOrganizacao[organizacao.status].tom}>
                  {statusOrganizacao[organizacao.status].rotulo}
                </SeloStatus>
              ),
            },
            ...(organizacao.bloqueioMotivo !== null
              ? [{ chave: 'Motivo do bloqueio', valor: organizacao.bloqueioMotivo }]
              : []),
            ...(organizacao.bloqueadaEm !== null
              ? [{ chave: 'Bloqueada em', valor: formatarDataHora(organizacao.bloqueadaEm) }]
              : []),
            { chave: 'Criada em', valor: formatarDataHora(organizacao.criadoEm) },
            {
              chave: 'Pedidos em andamento',
              valor: formatarQuantidade(organizacao.contagens.pedidosEmAndamento),
            },
            { chave: 'Landings', valor: formatarQuantidade(organizacao.contagens.landings) },
            {
              chave: 'Chaves de API ativas',
              valor: formatarQuantidade(organizacao.contagens.chavesApiAtivas),
            },
            {
              chave: 'Contas da Meta (BMs)',
              valor:
                organizacao.contagens.bms === null
                  ? '—'
                  : formatarQuantidade(organizacao.contagens.bms),
            },
          ]}
        />
      </Cartao>
      <Cartao
        titulo={`Membros (${formatarQuantidade(organizacao.totalMembros)})`}
        preenchido={false}
      >
        <TabelaDados
          rotulo="Membros da organização"
          colunas={COLUNAS_MEMBROS}
          linhas={organizacao.membros}
          chaveLinha={(m) => m.usuarioId}
        />
      </Cartao>
    </div>
  );
}

/**
 * `/plataforma/organizacoes/:idOrganizacao` (RF20 a RF22, RF24): dados, saldo e extrato; o
 * Super Admin ajusta o saldo (`plataforma:financeiro`) e bloqueia ou desbloqueia
 * (`plataforma:moderar`).
 */
export function PaginaOrganizacao() {
  const { idOrganizacao = '' } = useParams();
  const queryClient = useQueryClient();
  const { financeiro, moderar } = usePermissaoPlataforma();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosOrganizacao);
  const [ajustando, definirAjustando] = useState(false);
  const [mudandoBloqueio, definirMudandoBloqueio] = useState(false);
  const detalhe = useObterOrganizacaoPlataforma(idOrganizacao, {
    query: { meta: { erroTratadoNaTela: true }, retry: false },
  });
  const opcoesMutacao = { mutation: { meta: { erroTratadoNaTela: true } } };
  const bloquear = useBloquearOrganizacaoPlataforma(opcoesMutacao);
  const desbloquear = useDesbloquearOrganizacaoPlataforma(opcoesMutacao);

  if (detalhe.data === undefined) {
    return (
      <DetalheIndisponivel
        titulo="Organização"
        voltarPara="/plataforma/organizacoes"
        rotuloVoltar="Voltar para organizações"
        carregando={detalhe.isPending}
        erro={detalhe.error}
      />
    );
  }

  const organizacao = detalhe.data;
  const bloqueada = organizacao.status === 'BLOQUEADA';
  const mutacao = bloqueada ? desbloquear : bloquear;

  return (
    <>
      <CabecalhoPagina
        titulo={organizacao.nome}
        descricao={
          <SeloStatus tom={statusOrganizacao[organizacao.status].tom}>
            {statusOrganizacao[organizacao.status].rotulo}
          </SeloStatus>
        }
        acoes={
          <>
            <LinkVoltar para="/plataforma/organizacoes" />
            {financeiro && (
              <Botao
                variante="primario"
                onClick={() => {
                  definirAjustando(true);
                }}
              >
                Ajustar saldo
              </Botao>
            )}
            {moderar && (
              <Botao
                variante={bloqueada ? 'secundario' : 'perigo'}
                onClick={() => {
                  definirMudandoBloqueio(true);
                }}
              >
                {bloqueada ? 'Desbloquear' : 'Bloquear'}
              </Botao>
            )}
          </>
        }
      />
      <Abas
        rotulo="Seções da organização"
        valor={filtros.aba}
        aoMudar={(aba) => {
          definirFiltros({ aba, tipo: '', de: '', ate: '' });
        }}
        abas={[
          { valor: 'dados', rotulo: 'Dados', conteudo: <Dados organizacao={organizacao} /> },
          {
            valor: 'extrato',
            rotulo: 'Extrato',
            conteudo: (
              <ExtratoOrganizacao
                idOrganizacao={organizacao.id}
                filtros={filtros}
                definirFiltros={definirFiltros}
              />
            ),
          },
        ]}
      />
      {financeiro && (
        <ModalAjusteSaldo
          organizacao={organizacao}
          aberto={ajustando}
          aoFechar={() => {
            definirAjustando(false);
          }}
        />
      )}
      {moderar && (
        <ModalMotivo
          aberto={mudandoBloqueio}
          aoFechar={() => {
            definirMudandoBloqueio(false);
          }}
          titulo={bloqueada ? 'Desbloquear organização' : 'Bloquear organização'}
          descricao={
            bloqueada
              ? 'Os membros voltam a usar a organização.'
              : 'Os membros deixam de usar a organização até o desbloqueio.'
          }
          tituloConfirmacao={bloqueada ? 'Confirmar desbloqueio' : 'Confirmar bloqueio'}
          descricaoConfirmacao={`${bloqueada ? 'Desbloquear' : 'Bloquear'} ${organizacao.nome}?`}
          rotuloConfirmar={bloqueada ? 'Desbloquear' : 'Bloquear'}
          variante={bloqueada ? 'primario' : 'perigo'}
          enviando={mutacao.isPending}
          aoConfirmar={async (motivo) => {
            const atualizada = await mutacao.mutateAsync({
              id: organizacao.id,
              data: { motivo },
            });
            queryClient.setQueryData(
              getObterOrganizacaoPlataformaQueryKey(organizacao.id),
              atualizada,
            );
            exibirToast({
              tom: 'sucesso',
              titulo: bloqueada ? 'Organização desbloqueada' : 'Organização bloqueada',
            });
          }}
        />
      )}
    </>
  );
}
