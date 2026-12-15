import { useQueryClient } from '@tanstack/react-query';
import { Unplug } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  getListarBmsMetaQueryKey,
  getListarWabasMetaQueryKey,
  useListarBmsMeta,
  useObterConfiguracaoMeta,
} from '@/compartilhado/api/gerado/hooks/meta/meta';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { invalidarRecurso } from '@/compartilhado/api/sse';
import { organizacaoExigeSegundoFator } from '@/compartilhado/dominio/organizacao';
import { usePermissao } from '@/compartilhado/hooks/use-permissao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao, classesBotao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Cartao } from '@/compartilhado/ui/cartao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { EstadoVazio } from '@/compartilhado/ui/estado-vazio';
import { Modal } from '@/compartilhado/ui/modal';
import { AvisoMetaDesativada } from '../componentes/aviso-meta-desativada';
import { BotaoConectarMeta } from '../componentes/botao-conectar-meta';
import { CartaoBm } from '../componentes/cartao-bm';
import { DialogoDesconectarBm } from '../componentes/dialogo-desconectar-bm';
import { useConexaoMeta } from '../hooks/use-conexao-meta';

export const TEXTO_EXIGE_SEGUNDO_FATOR =
  'Ative a verificação em duas etapas para conectar contas da Meta.';
export const TEXTO_CONECTANDO = 'Conectando as BMs que você marcou na Meta…';
export const CAMINHO_SEGUNDO_FATOR_META =
  '/conta/seguranca?obrigatoria=1&voltar=%2Fintegracoes%2Fcontas-meta';

/**
 * `/integracoes/contas-meta` (RF01 a RF12): conexão pelo login da Meta, que volta para esta
 * mesma tela, e cartões das BMs com reautorizar, sincronizar e desconectar.
 */
export function PaginaContasMeta() {
  const queryClient = useQueryClient();
  const sessao = useSessao();
  const { podeNaApi } = usePermissao();
  const podeGerenciar = podeNaApi('meta:gerenciar');
  // Sem a 2FA, a API tira `meta:gerenciar` da sessão; o Admin vê o botão desabilitado (RF02).
  const exigeSegundoFator =
    organizacaoExigeSegundoFator(sessao) && sessao?.organizacaoAtiva?.perfil === 'ADMIN';
  const mostrarConectar = podeGerenciar || exigeSegundoFator;

  const configuracao = useObterConfiguracaoMeta({ query: { meta: { erroTratadoNaTela: true } } });
  const habilitado = configuracao.data?.habilitado === true;
  const bms = useListarBmsMeta({
    query: { enabled: habilitado, meta: { erroTratadoNaTela: true } },
  });
  const conexao = useConexaoMeta();
  const [desconectando, definirDesconectando] = useState<BmMeta | null>(null);
  const [avisoDesconexao, definirAvisoDesconexao] = useState<string | null>(null);

  const conectarDesabilitado = !habilitado || exigeSegundoFator;
  const botaoConectar = mostrarConectar ? (
    <BotaoConectarMeta
      aoClicar={conexao.iniciar}
      carregando={conexao.ocupado}
      desabilitado={conectarDesabilitado}
    />
  ) : undefined;

  function desconectou(aviso: string) {
    definirDesconectando(null);
    definirAvisoDesconexao(aviso);
    void invalidarRecurso(queryClient, getListarBmsMetaQueryKey()[0]);
    void invalidarRecurso(queryClient, getListarWabasMetaQueryKey()[0]);
  }

  function conteudo() {
    if (configuracao.isPending || (habilitado && bms.isPending)) {
      return (
        <Cartao>
          <Esqueleto linhas={4} rotulo="Carregando as contas Meta" />
        </Cartao>
      );
    }
    if (configuracao.isError) return <AvisoErroApi erro={configuracao.error} />;
    if (bms.isError) return <AvisoErroApi erro={bms.error} />;
    const itens = bms.data?.itens ?? [];
    if (itens.length === 0) {
      return (
        <Cartao>
          <EstadoVazio
            icone={<Unplug size={18} />}
            titulo="Nenhuma conta conectada"
            descricao="Conecte a conta Meta da empresa; não precisa ter número. Na tela da Meta, permita todas as BMs e contas do WhatsApp atuais e futuras, para as novas entrarem sozinhas."
          />
        </Cartao>
      );
    }
    return (
      <div className="flex flex-col gap-4">
        {itens.map((bm) => (
          <CartaoBm
            key={bm.id}
            bm={bm}
            podeSincronizar={podeNaApi('meta:ler')}
            podeGerenciar={podeGerenciar}
            reautorizacao={{
              aoClicar: conexao.iniciar,
              carregando: conexao.ocupado,
              desabilitado: !habilitado,
            }}
            aoDesconectar={definirDesconectando}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      <CabecalhoPagina
        titulo="Contas Meta"
        descricao="Business Portfolios e WABAs conectados à sua organização."
        acoes={botaoConectar}
      />
      <div className="flex flex-col gap-4">
        {configuracao.data?.habilitado === false && <AvisoMetaDesativada />}
        {exigeSegundoFator && (
          <Aviso
            tom="alerta"
            acao={
              <Link
                to={CAMINHO_SEGUNDO_FATOR_META}
                className={classesBotao({ tamanho: 'sm', variante: 'primario' })}
              >
                Ativar verificação em duas etapas
              </Link>
            }
          >
            {TEXTO_EXIGE_SEGUNDO_FATOR}
          </Aviso>
        )}
        {conexao.conectando && <Aviso tom="info">{TEXTO_CONECTANDO}</Aviso>}
        {conexao.avisos.map((aviso) => (
          <Aviso key={aviso} tom="alerta">
            {aviso}
          </Aviso>
        ))}
        <AvisoErroApi erro={conexao.erroApi} />
        {conteudo()}
      </div>
      {podeGerenciar && (
        <DialogoDesconectarBm
          bm={desconectando}
          aoFechar={() => {
            definirDesconectando(null);
          }}
          aoDesconectar={desconectou}
        />
      )}
      <Modal
        aberto={avisoDesconexao !== null}
        aoMudarAberto={(aberto) => {
          if (!aberto) definirAvisoDesconexao(null);
        }}
        titulo="Conta Meta desconectada"
        rodape={
          <Botao
            variante="primario"
            onClick={() => {
              definirAvisoDesconexao(null);
            }}
          >
            Entendi
          </Botao>
        }
      >
        {avisoDesconexao !== null && <Aviso tom="info">{avisoDesconexao}</Aviso>}
      </Modal>
    </>
  );
}
