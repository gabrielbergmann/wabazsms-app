import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { ErroApi } from '@/compartilhado/api/erro-api';
import { useAutorizarExtensao } from '@/compartilhado/api/gerado/hooks/extensao/extensao';
import type { AutorizarExtensao } from '@/compartilhado/api/gerado/modelos';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoAcesso } from '@/compartilhado/ui/cabecalho-acesso';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { enderecoRetornoSeguro, lerPedidoConexao } from '../dominio/pedido-conexao';

const TITULO = 'Conectar a extensão';

export const MENSAGEM_ABRIR_PELA_EXTENSAO = 'Abra esta página pelo botão Conectar da extensão.';
export const MENSAGEM_CANCELADO = 'Nada foi autorizado. Pode fechar esta janela.';
export const MENSAGEM_AUTORIZADO = 'Extensão autorizada. Voltando para ela…';
export const MENSAGEM_RETORNO_INVALIDO =
  'Não foi possível voltar para a extensão com segurança. Nada foi conectado.';

type Situacao = 'pronto' | 'cancelado' | 'autorizado' | 'retorno-invalido';

function Autorizacao({ pedido }: { pedido: AutorizarExtensao }) {
  const sessao = useSessao();
  const [situacao, definirSituacao] = useState<Situacao>('pronto');
  const autorizacao = useAutorizarExtensao({
    mutation: {
      meta: { erroTratadoNaTela: true },
      // RNF01: o endereço (com o código), o desafio e o estado não ficam no cache.
      gcTime: 0,
      onSuccess: ({ enderecoRetorno }) => {
        autorizacao.reset();
        const destino = enderecoRetornoSeguro(enderecoRetorno, pedido.extensaoId);
        if (destino === null) {
          definirSituacao('retorno-invalido');
          return;
        }
        definirSituacao('autorizado');
        window.location.assign(destino);
      },
    },
  });

  if (situacao === 'cancelado') return <Aviso tom="info">{MENSAGEM_CANCELADO}</Aviso>;
  if (situacao === 'autorizado') return <Aviso tom="sucesso">{MENSAGEM_AUTORIZADO}</Aviso>;
  if (situacao === 'retorno-invalido') {
    return <Aviso tom="erro">{MENSAGEM_RETORNO_INVALIDO}</Aviso>;
  }

  const { error: erro } = autorizacao;
  const naoReconhecida = erro instanceof ErroApi && erro.codigo === 'EXTENSAO_NAO_RECONHECIDA';
  return (
    <div className="flex flex-col gap-5">
      <ListaChaveValor
        itens={[
          {
            chave: 'Conta',
            valor: (
              <>
                {sessao?.usuario.nome}
                <span className="block text-texto-2">{sessao?.usuario.email}</span>
              </>
            ),
          },
          { chave: 'Organização', valor: sessao?.organizacaoAtiva?.nome },
          {
            chave: 'Poderá',
            valor: 'Ver os números com pedido aberto e os códigos recebidos',
          },
          { chave: 'Não poderá', valor: 'Comprar, cancelar ou ver seu saldo' },
          { chave: 'Duração', valor: 'Até 7 dias, ou 24 horas sem uso' },
        ]}
      />
      <Aviso tom="alerta">Só autorize se foi você quem clicou em Conectar na extensão.</Aviso>
      <p className="text-[12.5px] text-texto-2">
        Sair do app não desconecta a extensão. Use Sessões para encerrar.
      </p>
      <AvisoErroApi erro={erro} />
      <div className="flex flex-wrap justify-end gap-2">
        <Botao
          tamanho="lg"
          disabled={autorizacao.isPending}
          onClick={() => {
            definirSituacao('cancelado');
          }}
        >
          Cancelar
        </Botao>
        {!naoReconhecida && (
          <Botao
            variante="primario"
            tamanho="lg"
            carregando={autorizacao.isPending}
            onClick={() => {
              autorizacao.mutate({ data: pedido });
            }}
          >
            {erro === null ? 'Autorizar' : 'Tentar de novo'}
          </Botao>
        )}
      </div>
    </div>
  );
}

/**
 * `/extensao/conectar?extensao=&desafio=&estado=` (spec 010): a extensão abre esta página e o
 * cliente autoriza com um clique. Abrir a página nunca autoriza nada sozinho (ADR-001).
 */
export function PaginaConectarExtensao() {
  const [busca] = useSearchParams();
  const pedido = lerPedidoConexao(busca);
  return (
    <>
      <CabecalhoAcesso
        titulo={TITULO}
        descricao="A extensão do navegador quer ler seus códigos de verificação."
        focar
      />
      {pedido === null ? (
        <Aviso tom="info">{MENSAGEM_ABRIR_PELA_EXTENSAO}</Aviso>
      ) : (
        <Autorizacao pedido={pedido} />
      )}
    </>
  );
}
