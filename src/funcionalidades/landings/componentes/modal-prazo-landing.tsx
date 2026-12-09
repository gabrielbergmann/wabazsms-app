import { useState } from 'react';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import { useObterCarteira } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import { useListarPrecosLanding } from '@/compartilhado/api/gerado/hooks/landings/landings';
import type { PrecosLandingItensItem } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { Caixa } from '@/compartilhado/ui/caixa';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Escolha, GrupoEscolha } from '@/compartilhado/ui/escolha';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { Modal } from '@/compartilhado/ui/modal';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { formatarPrazo, TEXTO_CIENTE_SEM_GARANTIA } from '../dominio/regras-landing';
import { useCobrancaLanding, type ModoCobranca } from '../hooks/use-cobranca-landing';
import { AvisoErroCobranca } from './aviso-erro-cobranca';
import { AvisoSemGarantia } from './aviso-sem-garantia';
import { ListaPendencias } from './lista-pendencias';

const TEXTOS = {
  publicar: {
    titulo: 'Publicar landing page',
    descricao: 'Escolha por quanto tempo a página fica no ar. O valor sai do saldo da carteira.',
    tituloConfirmacao: 'Confirmar publicação',
    rotuloConfirmar: 'Publicar e pagar',
  },
  renovar: {
    titulo: 'Renovar landing page',
    descricao: 'Escolha quanto tempo somar ao vencimento. O valor sai do saldo da carteira.',
    tituloConfirmacao: 'Confirmar renovação',
    rotuloConfirmar: 'Renovar e pagar',
  },
} as const satisfies Record<ModoCobranca, unknown>;

export interface PropsModalPrazoLanding {
  idLanding: string;
  modo: ModoCobranca;
  aberto: boolean;
  aoFechar: () => void;
}

/**
 * Prazo e preço da publicação ou da renovação (RF25 a RF30, ADR-008): prazos e valores de
 * `GET /v1/landings/precos` (relidos a cada abertura), saldo atual e saldo após, aviso de que
 * a landing não garante a aprovação (confirmação obrigatória só ao publicar) e a
 * `ConfirmacaoAcao` de dinheiro, que gera a `Idempotency-Key`.
 */
export function ModalPrazoLanding({ idLanding, modo, aberto, aoFechar }: PropsModalPrazoLanding) {
  const textos = TEXTOS[modo];
  const [escolhido, definirEscolhido] = useState<PrecosLandingItensItem | null>(null);
  const [ciente, definirCiente] = useState(false);
  const [confirmando, definirConfirmando] = useState(false);
  const [recusaIncompleta, definirRecusaIncompleta] = useState<ErroApi | null>(null);
  const opcoesConsulta = { enabled: aberto, staleTime: 0, meta: { erroTratadoNaTela: true } };
  const precos = useListarPrecosLanding({ query: opcoesConsulta });
  const carteira = useObterCarteira({ query: opcoesConsulta });
  const cobranca = useCobrancaLanding(idLanding, modo);

  const saldo = carteira.data?.saldoDisponivelCentavos;
  const podeContinuar = escolhido !== null && (modo === 'renovar' || ciente);

  function fecharTudo() {
    definirEscolhido(null);
    definirCiente(false);
    definirConfirmando(false);
    definirRecusaIncompleta(null);
    cobranca.fechar();
    aoFechar();
  }

  function continuar() {
    definirRecusaIncompleta(null);
    cobranca.abrir();
    definirConfirmando(true);
  }

  function voltarAoPrazo() {
    cobranca.fechar();
    definirConfirmando(false);
  }

  function confirmar() {
    if (escolhido === null) return;
    cobranca.cobrar(escolhido.prazoHoras, (erro) => {
      if (erro.codigo !== 'LANDING_INCOMPLETA') return;
      // RF28: fecha a confirmação e mostra o que falta, com link para cada etapa.
      definirRecusaIncompleta(erro);
      voltarAoPrazo();
    });
  }

  const linhasResumo =
    escolhido === null
      ? []
      : [
          { rotulo: 'Prazo', valor: formatarPrazo(escolhido.prazoHoras) },
          { rotulo: 'Valor', valor: formatarDinheiro(escolhido.precoCentavos) },
          {
            rotulo: 'Saldo disponível',
            valor: saldo === undefined ? '—' : formatarDinheiro(saldo),
          },
        ];
  const resumo =
    escolhido === null ? null : (
      <ResumoValores
        linhas={linhasResumo}
        {...(saldo !== undefined && {
          total: {
            rotulo: 'Saldo após',
            valor: formatarDinheiro(saldo - escolhido.precoCentavos),
          },
        })}
      />
    );

  return (
    <>
      <Modal
        aberto={aberto && !confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) fecharTudo();
        }}
        titulo={textos.titulo}
        descricao={textos.descricao}
        tamanho="lg"
        rodape={
          <>
            <Botao onClick={fecharTudo}>Cancelar</Botao>
            <Botao variante="primario" disabled={!podeContinuar} onClick={continuar}>
              Continuar
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {recusaIncompleta !== null && (
            <Aviso tom="erro" codigoRastreio={recusaIncompleta.rastreio}>
              {recusaIncompleta.detail}
            </Aviso>
          )}
          {recusaIncompleta?.erros !== undefined && (
            <ListaPendencias
              idLanding={idLanding}
              pendencias={recusaIncompleta.erros}
              aoNavegar={fecharTudo}
            />
          )}
          {precos.isPending ? (
            <Esqueleto linhas={3} rotulo="Carregando os prazos" />
          ) : precos.isError ? (
            <AvisoErroApi erro={precos.error} />
          ) : (
            <GrupoEscolha legenda="Prazo">
              {precos.data.itens.map((item) => (
                <Escolha
                  key={item.prazoHoras}
                  nome="prazoHoras"
                  valor={String(item.prazoHoras)}
                  selecionada={escolhido?.prazoHoras === item.prazoHoras}
                  aoSelecionar={() => {
                    definirEscolhido(item);
                  }}
                  titulo={formatarPrazo(item.prazoHoras)}
                  adorno={<span className="num">{formatarDinheiro(item.precoCentavos)}</span>}
                />
              ))}
            </GrupoEscolha>
          )}
          {resumo}
          <AvisoSemGarantia />
          {modo === 'publicar' && (
            <Caixa marcado={ciente} aoMudar={definirCiente} rotulo={TEXTO_CIENTE_SEM_GARANTIA} />
          )}
        </div>
      </Modal>
      <ConfirmacaoAcao
        aberto={aberto && confirmando}
        aoMudarAberto={(proximo) => {
          if (!proximo) voltarAoPrazo();
        }}
        titulo={textos.tituloConfirmacao}
        descricao={
          escolhido === null
            ? undefined
            : `${formatarDinheiro(escolhido.precoCentavos)} saem do saldo da carteira agora.`
        }
        rotuloConfirmar={textos.rotuloConfirmar}
        variante="destaque"
        carregando={cobranca.enviando}
        aoConfirmar={confirmar}
      >
        <div className="flex flex-col gap-3">
          {resumo}
          <AvisoErroCobranca erro={cobranca.erro} />
        </div>
      </ConfirmacaoAcao>
    </>
  );
}
