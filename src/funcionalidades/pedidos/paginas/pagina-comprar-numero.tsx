import { ShoppingCart } from 'lucide-react';
import { useId, useState, type ComponentType } from 'react';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import { useObterCarteira } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import { useConsultarPrecos } from '@/compartilhado/api/gerado/hooks/pedidos/pedidos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { Caixa } from '@/compartilhado/ui/caixa';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { AvisoErroCompra } from '../componentes/aviso-erro-compra';
import { nivelDisponivel, OpcoesNivel } from '../componentes/opcoes-nivel';
import { linhasDaCompra, ResumoCompra } from '../componentes/resumo-compra';
import {
  corpoDaCompra,
  ESTADO_INICIAL_COMPRA,
  esquemaCompra,
  type AtivacaoWabaCompra,
  type EstadoCompra,
} from '../esquemas/esquema-compra';
import { useComprarNumero } from '../hooks/use-comprar-numero';

export const TEXTO_ACEITE = 'Li e concordo: com o código entregue, a compra está concluída.';
export const DICA_ESCOLHER_NIVEL = 'Escolha um nível disponível para continuar.';
export const DICA_MARCAR_ACEITE = 'Marque o aceite da regra de venda concluída para continuar.';
export const DICA_REVISAR_WABA = 'Revise os dados da ativação na WABA para continuar.';

/** Contrato da seção de ativação na WABA que a spec 006 encaixa no formulário (ADR-004). */
export interface PropsSecaoAtivacaoWaba {
  valor: AtivacaoWabaCompra | null;
  aoMudar: (valor: AtivacaoWabaCompra | null) => void;
  /** Recusa da compra por causa da ativação (RF19 da spec 006), mostrada no cartão da WABA. */
  erro?: ErroApi | null;
}

export interface PropsPaginaComprarNumero {
  /** Espaço entre "Nível" e "Resumo da compra", preenchido pela spec 006 (RF11). */
  SecaoAtivacaoWaba?: ComponentType<PropsSecaoAtivacaoWaba>;
}

/**
 * `/pedidos/novo` (RF05 a RF11): nível, resumo com saldo, aviso de venda concluída com aceite
 * obrigatório e confirmação de dinheiro com `Idempotency-Key`.
 */
export function PaginaComprarNumero({ SecaoAtivacaoWaba }: PropsPaginaComprarNumero = {}) {
  const idDica = useId();
  const precos = useConsultarPrecos({ query: { meta: { erroTratadoNaTela: true } } });
  const carteira = useObterCarteira({ query: { meta: { erroTratadoNaTela: true } } });
  const compra = useComprarNumero();
  const [estado, definirEstado] = useState<EstadoCompra>(ESTADO_INICIAL_COMPRA);
  const [confirmando, definirConfirmando] = useState(false);
  const [erroAtivacao, definirErroAtivacao] = useState<ErroApi | null>(null);

  const itens = precos.data?.itens ?? [];
  const item = itens.find((opcao) => opcao.nivel === estado.nivel);
  // Um nível que ficou indisponível depois de recarregar os preços deixa de valer.
  const nivelValido = item !== undefined && nivelDisponivel(item);
  const validacao = esquemaCompra.safeParse({
    ...estado,
    nivel: nivelValido ? estado.nivel : undefined,
  });
  const dica = !nivelValido
    ? DICA_ESCOLHER_NIVEL
    : !estado.aceite
      ? DICA_MARCAR_ACEITE
      : validacao.success
        ? null
        : DICA_REVISAR_WABA;

  function mudar(parcial: Partial<EstadoCompra>) {
    definirEstado((atual) => ({ ...atual, ...parcial }));
  }

  function abrirConfirmacao() {
    if (!validacao.success) return;
    definirErroAtivacao(null);
    compra.abrir();
    definirConfirmando(true);
  }

  function fecharConfirmacao(aberto: boolean) {
    if (aberto) return;
    compra.fechar();
    definirConfirmando(false);
  }

  function confirmar() {
    if (!validacao.success) return;
    // Recusa da ativação: volta ao formulário com o erro no cartão da WABA (RF19 da 006).
    compra.comprar(corpoDaCompra(validacao.data), (erro) => {
      definirErroAtivacao(erro);
      compra.fechar();
      definirConfirmando(false);
    });
  }

  const cabecalho = (
    <CabecalhoPagina
      titulo="Comprar número"
      descricao="Escolha o nível e receba o código de verificação do WhatsApp na tela."
    />
  );

  if (precos.isPending) {
    return (
      <>
        {cabecalho}
        <Cartao>
          <Esqueleto linhas={5} rotulo="Carregando os níveis" />
        </Cartao>
      </>
    );
  }

  if (precos.data === undefined) {
    return (
      <>
        {cabecalho}
        <AvisoErroApi erro={precos.error} />
      </>
    );
  }

  return (
    <>
      {cabecalho}
      <div className="grid grid-cols-[minmax(0,1fr)_380px] items-start gap-4 max-[1101px]:grid-cols-1">
        <div className="flex flex-col gap-4">
          <Cartao titulo="Nível">
            <OpcoesNivel
              itens={itens}
              selecionado={estado.nivel}
              aoSelecionar={(nivel) => {
                mudar({ nivel });
              }}
            />
          </Cartao>
          {SecaoAtivacaoWaba !== undefined && (
            <SecaoAtivacaoWaba
              valor={estado.ativacaoWaba}
              erro={erroAtivacao}
              aoMudar={(ativacaoWaba) => {
                mudar({ ativacaoWaba });
                if (ativacaoWaba === null) definirErroAtivacao(null);
              }}
            />
          )}
        </div>
        <Cartao titulo="Resumo da compra">
          <div className="flex flex-col gap-4">
            <ResumoCompra
              item={nivelValido ? item : undefined}
              saldoCentavos={carteira.data?.saldoDisponivelCentavos}
              ativacaoWaba={estado.ativacaoWaba}
            />
            {carteira.isError && (
              <Aviso tom="alerta">Não foi possível ler o saldo agora. A compra continua.</Aviso>
            )}
            <Aviso tom="alerta" titulo="Venda concluída">
              {precos.data.avisoVendaConcluida}
            </Aviso>
            <Caixa
              marcado={estado.aceite}
              aoMudar={(aceite) => {
                mudar({ aceite });
              }}
              rotulo={TEXTO_ACEITE}
            />
            <div className="flex flex-col gap-1.5">
              <Botao
                variante="destaque"
                className="w-full"
                icone={<ShoppingCart aria-hidden="true" size={15} />}
                disabled={!validacao.success}
                aria-describedby={dica === null ? undefined : idDica}
                onClick={abrirConfirmacao}
              >
                Comprar número
              </Botao>
              {dica !== null && (
                <p id={idDica} className="text-center text-[12.5px] text-texto-2">
                  {dica}
                </p>
              )}
            </div>
          </div>
        </Cartao>
      </div>
      <ConfirmacaoAcao
        aberto={confirmando}
        aoMudarAberto={fecharConfirmacao}
        titulo="Confirmar compra"
        descricao="O valor sai do saldo da organização agora e volta se o código não chegar."
        rotuloCancelar="Voltar"
        rotuloConfirmar={compra.erro === null ? 'Confirmar compra' : 'Tentar de novo'}
        variante="destaque"
        carregando={compra.enviando}
        aoConfirmar={confirmar}
      >
        <div className="flex flex-col gap-3">
          <ResumoValores
            linhas={linhasDaCompra(item, estado.ativacaoWaba)}
            total={{
              rotulo: 'Total',
              valor: <span className="num">{formatarDinheiro(item?.precoCentavos ?? 0)}</span>,
            }}
          />
          <Aviso tom="alerta">{precos.data.avisoVendaConcluida}</Aviso>
          <AvisoErroCompra erro={compra.erro} />
        </div>
      </ConfirmacaoAcao>
    </>
  );
}
