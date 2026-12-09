import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  getObterUsuarioPlataformaQueryKey,
  useBloquearUsuarioPlataforma,
  useDesbloquearUsuarioPlataforma,
  useObterUsuarioPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { UsuarioPlataformaDetalhe } from '@/compartilhado/api/gerado/modelos';
import { statusOrganizacao } from '@/compartilhado/dominio/organizacao';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { statusUsuario } from '@/compartilhado/dominio/status-usuario';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { DetalheIndisponivel, LinkVoltar } from '../componentes/estado-nao-encontrado';
import { ModalMotivo } from '../componentes/modal-motivo';
import { rotuloPerfilMembro } from '../componentes/selo-membro';
import { usePermissaoPlataforma } from '../hooks/use-permissao-plataforma';

type Vinculo = UsuarioPlataformaDetalhe['organizacoes'][number];

const COLUNAS_ORGANIZACOES: ColunaTabela<Vinculo>[] = [
  {
    id: 'nome',
    titulo: 'Organização',
    celula: (o) => (
      <Link to={`/plataforma/organizacoes/${o.organizacaoId}`} className="font-medium underline">
        {o.nome}
      </Link>
    ),
  },
  { id: 'perfil', titulo: 'Perfil', celula: (o) => rotuloPerfilMembro(o.perfil) },
  {
    id: 'status',
    titulo: 'Status da organização',
    celula: (o) => (
      <SeloStatus tom={statusOrganizacao[o.status].tom}>
        {statusOrganizacao[o.status].rotulo}
      </SeloStatus>
    ),
  },
];

/**
 * `/plataforma/usuarios/:idUsuario` (RF23 a RF25): dados, organizações e o bloqueio pelo
 * Super Admin com motivo; `PLATAFORMA_USUARIO_PROTEGIDO` aparece no modal.
 */
export function PaginaUsuario() {
  const { idUsuario = '' } = useParams();
  const queryClient = useQueryClient();
  const { moderar } = usePermissaoPlataforma();
  const [mudandoBloqueio, definirMudandoBloqueio] = useState(false);
  const detalhe = useObterUsuarioPlataforma(idUsuario, {
    query: { meta: { erroTratadoNaTela: true }, retry: false },
  });
  const opcoesMutacao = { mutation: { meta: { erroTratadoNaTela: true } } };
  const bloquear = useBloquearUsuarioPlataforma(opcoesMutacao);
  const desbloquear = useDesbloquearUsuarioPlataforma(opcoesMutacao);

  if (detalhe.data === undefined) {
    return (
      <DetalheIndisponivel
        titulo="Usuário"
        voltarPara="/plataforma/usuarios"
        rotuloVoltar="Voltar para usuários"
        carregando={detalhe.isPending}
        erro={detalhe.error}
      />
    );
  }

  const usuario = detalhe.data;
  const bloqueado = usuario.status === 'BLOQUEADO';
  const mutacao = bloqueado ? desbloquear : bloquear;

  return (
    <>
      <CabecalhoPagina
        titulo={usuario.nome}
        descricao={
          <SeloStatus tom={statusUsuario[usuario.status].tom}>
            {statusUsuario[usuario.status].rotulo}
          </SeloStatus>
        }
        acoes={
          <>
            <LinkVoltar para="/plataforma/usuarios" />
            {moderar && (
              <Botao
                variante={bloqueado ? 'secundario' : 'perigo'}
                onClick={() => {
                  definirMudandoBloqueio(true);
                }}
              >
                {bloqueado ? 'Desbloquear' : 'Bloquear'}
              </Botao>
            )}
          </>
        }
      />
      <div className="flex flex-col gap-4">
        <Cartao titulo="Dados do usuário">
          <ListaChaveValor
            itens={[
              { chave: 'E-mail', valor: usuario.email },
              {
                chave: 'Documento',
                valor:
                  usuario.documento === null
                    ? '—'
                    : `${usuario.documento.tipo} ${usuario.documento.numero}`,
              },
              { chave: 'E-mail confirmado', valor: usuario.emailConfirmado ? 'Sim' : 'Não' },
              {
                chave: 'Verificação em duas etapas',
                valor: usuario.doisFatoresAtivo ? 'Ativa' : 'Inativa',
              },
              {
                chave: 'Perfil de plataforma',
                valor:
                  usuario.perfilPlataforma === null ? '—' : rotuloPerfil[usuario.perfilPlataforma],
              },
              ...(usuario.bloqueioMotivo !== null
                ? [{ chave: 'Motivo do bloqueio', valor: usuario.bloqueioMotivo }]
                : []),
              ...(usuario.bloqueadoEm !== null
                ? [{ chave: 'Bloqueado em', valor: formatarDataHora(usuario.bloqueadoEm) }]
                : []),
              {
                chave: 'Último acesso',
                valor:
                  usuario.ultimoLoginEm === null ? '—' : formatarDataHora(usuario.ultimoLoginEm),
              },
              { chave: 'Criado em', valor: formatarDataHora(usuario.criadoEm) },
            ]}
          />
        </Cartao>
        <Cartao titulo="Organizações" preenchido={false}>
          <TabelaDados
            rotulo="Organizações do usuário"
            colunas={COLUNAS_ORGANIZACOES}
            linhas={usuario.organizacoes}
            chaveLinha={(o) => o.organizacaoId}
          />
        </Cartao>
      </div>
      {moderar && (
        <ModalMotivo
          aberto={mudandoBloqueio}
          aoFechar={() => {
            definirMudandoBloqueio(false);
          }}
          titulo={bloqueado ? 'Desbloquear usuário' : 'Bloquear usuário'}
          descricao={
            bloqueado
              ? 'A pessoa volta a entrar no WabazSMS.'
              : 'A pessoa deixa de entrar no WabazSMS e as sessões dela são encerradas.'
          }
          tituloConfirmacao={bloqueado ? 'Confirmar desbloqueio' : 'Confirmar bloqueio'}
          descricaoConfirmacao={`${bloqueado ? 'Desbloquear' : 'Bloquear'} ${usuario.nome}?`}
          rotuloConfirmar={bloqueado ? 'Desbloquear' : 'Bloquear'}
          variante={bloqueado ? 'primario' : 'perigo'}
          enviando={mutacao.isPending}
          aoConfirmar={async (motivo) => {
            const atualizado = await mutacao.mutateAsync({ id: usuario.id, data: { motivo } });
            queryClient.setQueryData(getObterUsuarioPlataformaQueryKey(usuario.id), atualizado);
            exibirToast({
              tom: 'sucesso',
              titulo: bloqueado ? 'Usuário desbloqueado' : 'Usuário bloqueado',
            });
          }}
        />
      )}
    </>
  );
}
