import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { BmMeta } from '@/compartilhado/api/gerado/modelos';
import { Botao } from '@/compartilhado/ui/botao';
import { Modal } from '@/compartilhado/ui/modal';
import { useSincronizarBm } from '../hooks/use-sincronizar-bm';
import { BotaoSincronizarBm } from './botao-sincronizar-bm';
import { LinkCriarWaba, PassosCriarWaba } from './criar-waba-na-meta';

export interface PropsAcoesWabas {
  bm: BmMeta;
  nome: string;
  tamanho?: 'sm';
}

/**
 * "Adicionar WABA" e "Sincronizar" de uma BM, com ou sem WABAs (RF11, RF14c). A espera da
 * sincronização fica aqui, e não na janela, para continuar depois que ela fecha.
 */
export function AcoesWabas({ bm, nome, tamanho }: PropsAcoesWabas) {
  const [aberto, definirAberto] = useState(false);
  const sincronizacao = useSincronizarBm(bm.id);
  const propsTamanho = tamanho === undefined ? {} : { tamanho };
  const fechar = () => {
    definirAberto(false);
  };

  return (
    <>
      {/* Com a autorização vencida, a conta nova não entraria pela sincronização. */}
      {bm.status === 'CONECTADA' && (
        <Botao
          {...propsTamanho}
          icone={<Plus aria-hidden="true" size={14} />}
          aria-label={`Adicionar WABA em ${nome}`}
          onClick={() => {
            definirAberto(true);
          }}
        >
          Adicionar WABA
        </Botao>
      )}
      <BotaoSincronizarBm nome={nome} sincronizacao={sincronizacao} {...propsTamanho} />
      <Modal
        aberto={aberto}
        aoMudarAberto={definirAberto}
        tamanho="lg"
        titulo="Adicionar WABA"
        descricao={`Crie uma conta do WhatsApp na BM ${nome}. A criação é feita na Meta.`}
        rodape={
          <>
            <BotaoSincronizarBm nome={nome} sincronizacao={sincronizacao} aoPedir={fechar} />
            <LinkCriarWaba metaBmId={bm.metaBmId} />
          </>
        }
      >
        <PassosCriarWaba nomeBm={nome} aoIrParaContas={fechar} />
      </Modal>
    </>
  );
}
