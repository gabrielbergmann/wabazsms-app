import { Link } from 'react-router';
import type { SessaoAtualOrganizacoesItemStatus } from '@/compartilhado/api/gerado/modelos';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Avatar } from '@/compartilhado/ui/avatar';
import { classesBotao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { SeloStatus, type ConfigSelo } from '@/compartilhado/ui/selo-status';

const SELO_ORGANIZACAO = {
  ATIVA: { rotulo: 'Ativa', tom: 'sucesso' },
  BLOQUEADA: { rotulo: 'Bloqueada', tom: 'erro' },
} as const satisfies Record<SessaoAtualOrganizacoesItemStatus, ConfigSelo>;

/** Aba "Dados" (RF29, ADR-006): só leitura; a senha muda pelo fluxo de redefinição. */
export function PaginaDados() {
  const sessao = useSessao();
  if (sessao === undefined) return null;
  const { usuario, organizacoes } = sessao;
  const formas = [usuario.temSenha && 'Senha', usuario.googleVinculado && 'Google'].filter(
    (forma) => forma !== false,
  );

  return (
    <div className="flex flex-col gap-5">
      <Cartao titulo="Perfil">
        <div className="mb-5 flex items-center gap-3.5">
          <Avatar nome={usuario.nome} tamanho="lg" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold">{usuario.nome}</p>
            <p className="truncate text-texto-2">{usuario.email}</p>
          </div>
        </div>
        <ListaChaveValor
          itens={[
            { chave: 'Nome', valor: usuario.nome },
            {
              chave: 'E-mail',
              valor: (
                <span className="flex flex-wrap items-center gap-2">
                  {usuario.email}
                  {usuario.emailConfirmado ? (
                    <SeloStatus tom="sucesso">Confirmado</SeloStatus>
                  ) : (
                    <SeloStatus tom="alerta">Não confirmado</SeloStatus>
                  )}
                </span>
              ),
            },
            {
              chave: 'Formas de entrar',
              valor: (
                <span className="flex flex-wrap gap-1.5">
                  {formas.map((forma) => (
                    <SeloStatus key={forma}>{forma}</SeloStatus>
                  ))}
                </span>
              ),
            },
            ...(usuario.perfilPlataforma !== null
              ? [{ chave: 'Perfil na plataforma', valor: rotuloPerfil[usuario.perfilPlataforma] }]
              : []),
          ]}
        />
      </Cartao>

      <Cartao titulo="Organizações" preenchido={organizacoes.length === 0}>
        {organizacoes.length === 0 ? (
          <p className="text-texto-2">Você ainda não faz parte de nenhuma organização.</p>
        ) : (
          <ul className="divide-y divide-borda">
            {organizacoes.map((organizacao) => (
              <li
                key={organizacao.id}
                className="flex flex-wrap items-center justify-between gap-3 px-[18px] py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{organizacao.nome}</p>
                  <p className="text-[12.5px] text-texto-2">{rotuloPerfil[organizacao.perfil]}</p>
                </div>
                <SeloStatus tom={SELO_ORGANIZACAO[organizacao.status].tom} ponto>
                  {SELO_ORGANIZACAO[organizacao.status].rotulo}
                </SeloStatus>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <Cartao titulo="Senha">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-texto-2">
            {usuario.temSenha
              ? 'Para trocar a senha, enviamos um link para seu e-mail. Ao trocar, as outras sessões são encerradas.'
              : 'Você entra pelo Google. Crie uma senha para entrar também com e-mail.'}
          </p>
          <Link to="/esqueci-senha" className={classesBotao()}>
            {usuario.temSenha ? 'Redefinir senha' : 'Criar senha'}
          </Link>
        </div>
      </Cartao>
    </div>
  );
}
