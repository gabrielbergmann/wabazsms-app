import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { chaveSessao } from '@/compartilhado/api/sessao';
import { useSessao } from '@/compartilhado/hooks/use-sessao';
import { Aviso } from '@/compartilhado/ui/aviso';
import { Botao } from '@/compartilhado/ui/botao';
import { Cartao } from '@/compartilhado/ui/cartao';
import { SeloStatus } from '@/compartilhado/ui/selo-status';
import { caminhoSeguro } from '@/compartilhado/utilitarios/caminho-seguro';
import { AtivacaoDoisFatores } from '../componentes/ativacao-dois-fatores';
import { CodigosRecuperacao } from '../componentes/codigos-recuperacao';
import { DesativacaoDoisFatores } from '../componentes/desativacao-dois-fatores';
import { NovosCodigosRecuperacao } from '../componentes/novos-codigos-recuperacao';

export const MENSAGEM_SEGUNDO_FATOR_OBRIGATORIO =
  'Para acessar esta área, ative a verificação em duas etapas.';

/** Aba "Segurança" (RF30 a RF34, RF42). */
export function PaginaSeguranca() {
  const sessao = useSessao();
  const queryClient = useQueryClient();
  const navegar = useNavigate();
  const [busca] = useSearchParams();
  const obrigatoria = busca.get('obrigatoria') === '1';
  const voltar = busca.get('voltar');
  // Códigos só na memória desta tela, até o usuário concluir (RF31, RF34).
  const [codigos, definirCodigos] = useState<readonly string[] | null>(null);
  const [veioDaAtivacao, definirVeioDaAtivacao] = useState(false);
  const [desativando, definirDesativando] = useState(false);
  const [gerandoCodigos, definirGerandoCodigos] = useState(false);

  if (sessao === undefined) return null;
  const ativa = sessao.usuario.doisFatoresAtivo;

  async function concluirCodigos() {
    definirCodigos(null);
    await queryClient.invalidateQueries({ queryKey: chaveSessao() });
    if (veioDaAtivacao && obrigatoria) await navegar(caminhoSeguro(voltar));
    definirVeioDaAtivacao(false);
  }

  return (
    <div className="flex flex-col gap-5">
      {obrigatoria && !ativa && <Aviso tom="alerta">{MENSAGEM_SEGUNDO_FATOR_OBRIGATORIO}</Aviso>}
      <Cartao
        titulo="Verificação em duas etapas"
        subtitulo="Código do aplicativo autenticador ao entrar."
        acoes={
          ativa ? (
            <SeloStatus tom="sucesso" ponto>
              Ativa
            </SeloStatus>
          ) : (
            <SeloStatus tom="neutro" ponto>
              Inativa
            </SeloStatus>
          )
        }
      >
        {ativa ? (
          <div className="flex flex-col gap-4">
            <p className="max-w-prose text-texto-2">
              Ao entrar, pedimos o código do aplicativo. Se perder o celular, use um código de
              recuperação.
            </p>
            <div className="flex flex-wrap gap-2">
              <Botao
                onClick={() => {
                  definirGerandoCodigos(true);
                }}
              >
                Gerar novos códigos de recuperação
              </Botao>
              <Botao
                variante="perigo"
                onClick={() => {
                  definirDesativando(true);
                }}
              >
                Desativar
              </Botao>
            </div>
          </div>
        ) : (
          <AtivacaoDoisFatores
            aoAtivar={(novos) => {
              definirVeioDaAtivacao(true);
              definirCodigos(novos);
              // A ativação troca a sessão (cookie novo) e encerra as outras: buscar a sessão
              // nova já reabre o fluxo de eventos com ela, antes de a API avisar o fluxo
              // antigo com `sessao.encerrada` (que, mesmo assim, não desloga esta aba).
              void queryClient.invalidateQueries({ queryKey: chaveSessao() });
            }}
          />
        )}
      </Cartao>
      <NovosCodigosRecuperacao
        aberto={gerandoCodigos}
        aoMudarAberto={definirGerandoCodigos}
        aoGerar={definirCodigos}
      />
      <DesativacaoDoisFatores
        sessao={sessao}
        aberto={desativando}
        aoMudarAberto={definirDesativando}
      />
      <CodigosRecuperacao codigos={codigos} aoConcluir={() => void concluirCodigos()} />
    </div>
  );
}
