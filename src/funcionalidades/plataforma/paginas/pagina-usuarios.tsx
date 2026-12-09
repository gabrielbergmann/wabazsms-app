import { useNavigate } from 'react-router';
import { useListarUsuariosPlataforma } from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { UsuarioPlataformaResumo } from '@/compartilhado/api/gerado/modelos';
import { rotuloPerfil } from '@/compartilhado/dominio/perfis';
import { statusUsuario } from '@/compartilhado/dominio/status-usuario';
import { useBuscaAdiada } from '@/compartilhado/hooks/use-busca-adiada';
import { useFiltrosUrl } from '@/compartilhado/hooks/use-filtros-url';
import { BarraFiltros } from '@/compartilhado/ui/barra-filtros';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Selecao } from '@/compartilhado/ui/selecao';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { TabelaDados, type ColunaTabela } from '@/compartilhado/ui/tabela-dados';
import { formatarDataHora } from '@/compartilhado/utilitarios/datas';
import { AvisoErroPlataforma } from '../componentes/aviso-erro-plataforma';
import {
  esquemaFiltrosUsuarios,
  parametrosUsuarios,
  TAMANHO_PAGINA_PLATAFORMA,
} from '../esquemas/filtros';

const OPCOES_STATUS = Object.entries(statusUsuario).map(([valor, config]) => ({
  valor,
  rotulo: config.rotulo,
}));

const OPCOES_PERFIL = (['SUPER_ADMIN', 'SUPORTE'] as const).map((perfil) => ({
  valor: perfil,
  rotulo: rotuloPerfil[perfil],
}));

const COLUNAS: ColunaTabela<UsuarioPlataformaResumo>[] = [
  {
    id: 'nome',
    titulo: 'Usuário',
    celula: (u) => (
      <div className="flex flex-col">
        <span className="font-medium">{u.nome}</span>
        <span className="text-[12.5px] text-texto-2">{u.email}</span>
      </div>
    ),
  },
  {
    id: 'perfil',
    titulo: 'Perfil de plataforma',
    ocultarNoCelular: true,
    celula: (u) => (u.perfilPlataforma === null ? '—' : rotuloPerfil[u.perfilPlataforma]),
  },
  {
    id: 'doisFatores',
    titulo: 'Verificação em duas etapas',
    ocultarNoCelular: true,
    celula: (u) => (u.doisFatoresAtivo ? 'Ativa' : 'Inativa'),
  },
  {
    id: 'status',
    titulo: 'Status',
    celula: (u) => (
      <SeloStatus tom={statusUsuario[u.status].tom}>{statusUsuario[u.status].rotulo}</SeloStatus>
    ),
  },
  {
    id: 'ultimoLogin',
    titulo: 'Último acesso',
    ocultarNoCelular: true,
    celula: (u) => (u.ultimoLoginEm === null ? '—' : formatarDataHora(u.ultimoLoginEm)),
  },
];

/** `/plataforma/usuarios` (RF23): busca, status e perfil de plataforma na URL. */
export function PaginaUsuarios() {
  const navegar = useNavigate();
  const [filtros, definirFiltros] = useFiltrosUrl(esquemaFiltrosUsuarios);
  const busca = useBuscaAdiada(filtros.busca, (valor) => {
    definirFiltros({ busca: valor });
  });
  const lista = useListarUsuariosPlataforma(parametrosUsuarios(filtros), {
    query: { meta: { erroTratadoNaTela: true } },
  });

  return (
    <>
      <CabecalhoPagina titulo="Usuários" descricao="Todas as pessoas com conta na plataforma." />
      <Cartao preenchido={false}>
        <BarraFiltros
          busca={{
            valor: busca.texto,
            aoMudar: busca.mudar,
            rotulo: 'Buscar usuário',
            placeholder: 'Nome ou e-mail…',
          }}
        >
          <Selecao
            aria-label="Status"
            tamanho="sm"
            textoVazio="Todos os status"
            opcoes={OPCOES_STATUS}
            value={filtros.status}
            onChange={(evento) => {
              definirFiltros({
                status: esquemaFiltrosUsuarios.shape.status.parse(evento.target.value),
              });
            }}
          />
          <Selecao
            aria-label="Perfil de plataforma"
            tamanho="sm"
            textoVazio="Todos os perfis"
            opcoes={OPCOES_PERFIL}
            value={filtros.perfilPlataforma}
            onChange={(evento) => {
              definirFiltros({
                perfilPlataforma: esquemaFiltrosUsuarios.shape.perfilPlataforma.parse(
                  evento.target.value,
                ),
              });
            }}
          />
        </BarraFiltros>
        {lista.isError ? (
          <div className="p-[18px]">
            <AvisoErroPlataforma erro={lista.error} />
          </div>
        ) : (
          <TabelaDados
            rotulo="Usuários"
            colunas={COLUNAS}
            linhas={lista.data?.itens}
            chaveLinha={(u) => u.id}
            carregando={lista.isPending}
            aoClicarLinha={(u) => {
              void navegar(`/plataforma/usuarios/${u.id}`);
            }}
            vazio={
              <EstadoVazio
                titulo="Nenhum usuário encontrado"
                descricao="Mude a busca ou os filtros."
              />
            }
            paginacao={{
              pagina: filtros.pagina,
              tamanho: TAMANHO_PAGINA_PLATAFORMA,
              total: lista.data?.total ?? 0,
              aoMudar: (pagina) => {
                definirFiltros({ pagina });
              },
            }}
          />
        )}
      </Cartao>
    </>
  );
}
