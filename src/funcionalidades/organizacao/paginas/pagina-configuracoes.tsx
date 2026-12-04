import { useObterOrganizacao } from '@/compartilhado/api/gerado/hooks/organizacao/organizacao';
import { statusOrganizacao } from '@/compartilhado/dominio/organizacao';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { FormularioOrganizacao } from '../componentes/formulario-organizacao';

/** `/organizacao/configuracoes`: dados cadastrais da organização (RF06 a RF09, ADR-008). */
export function PaginaConfiguracoes() {
  const { podeNaApi } = usePermissao();
  const organizacao = useObterOrganizacao({ query: { meta: { erroTratadoNaTela: true } } });
  const status = organizacao.data === undefined ? null : statusOrganizacao[organizacao.data.status];

  return (
    <>
      <CabecalhoPagina
        titulo="Configurações"
        descricao="Dados cadastrais da organização, usados nas comunicações com a sua equipe."
      />
      <Cartao
        className="max-w-[720px]"
        titulo="Dados da organização"
        subtitulo="Nome, documento e contatos da organização."
        acoes={
          status === null ? undefined : (
            <SeloStatus tom={status.tom} ponto>
              {status.rotulo}
            </SeloStatus>
          )
        }
      >
        {organizacao.isError ? (
          <AvisoErroApi erro={organizacao.error} />
        ) : organizacao.isPending ? (
          <Esqueleto linhas={4} rotulo="Carregando dados da organização…" />
        ) : (
          <FormularioOrganizacao
            organizacao={organizacao.data}
            podeEditar={podeNaApi('organizacao:editar')}
          />
        )}
      </Cartao>
    </>
  );
}
