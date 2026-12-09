import { QrCode } from 'lucide-react';
import { useState } from 'react';
import type { ErroApi } from '@/compartilhado/api/erro-api';
import { useObterCarteira } from '@/compartilhado/api/gerado/hooks/carteira/carteira';
import type { CarteiraResumo } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CabecalhoPagina } from '@/compartilhado/ui/cabecalho-pagina';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { EntradaDinheiro } from '@/compartilhado/ui/entrada-dinheiro';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { Segmentado } from '@/compartilhado/ui/segmentado';
import { Stepper } from '@/compartilhado/ui/stepper';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import { AvisoErroRecarga } from '../componentes/aviso-erro-recarga';
import { PassoTermos, TEXTO_SALDO_SEM_DEVOLUCAO } from '../componentes/passo-termos';
import { criarEsquemaRecarga, valoresSugeridos } from '../esquemas/esquema-recarga';
import { useAceitarTermosDaCarteira } from '../hooks/use-aceitar-termos';
import { useCriarRecargaPix } from '../hooks/use-criar-recarga';

const ETAPAS = ['Termos de Uso', 'Valor'] as const;

/** "R$ 50" para 5000 centavos (rótulo curto dos valores sugeridos, RF08). */
function rotuloSugerido(centavos: number): string {
  return `R$ ${String(centavos / 100)}`;
}

/** Formulário de valor (RF08 a RF11), com a carteira já lida e os Termos aceitos. */
function FormularioValor({
  carteira,
  aoRecusarTermos,
}: {
  carteira: CarteiraResumo;
  aoRecusarTermos: (erro: ErroApi) => void;
}) {
  const recarga = useCriarRecargaPix();
  const [valorCentavos, definirValorCentavos] = useState<number | null>(null);
  const [validar, definirValidar] = useState(false);
  const [erroValorApi, definirErroValorApi] = useState<string | undefined>(undefined);
  const [confirmando, definirConfirmando] = useState(false);

  const limites = carteira.recarga;
  const validacao = criarEsquemaRecarga(limites).safeParse({
    valorCentavos: valorCentavos ?? undefined,
  });
  const erroValor =
    erroValorApi ??
    (validar && !validacao.success ? validacao.error.issues[0]?.message : undefined);
  const valorValido = validacao.success ? validacao.data.valorCentavos : null;

  function mudarValor(centavos: number | null) {
    definirValorCentavos(centavos);
    definirErroValorApi(undefined);
  }

  function gerarPix() {
    definirValidar(true);
    if (!validacao.success) return;
    recarga.abrir();
    definirConfirmando(true);
  }

  function fecharConfirmacao(aberto: boolean) {
    if (aberto) return;
    recarga.fechar();
    definirConfirmando(false);
  }

  function confirmar() {
    if (valorValido === null) return;
    recarga.criar(valorValido, {
      aoRecusarTermos: (erro) => {
        definirConfirmando(false);
        aoRecusarTermos(erro);
      },
      aoRecusarValor: (mensagem) => {
        definirConfirmando(false);
        definirErroValorApi(mensagem);
      },
    });
  }

  const sugeridos = valoresSugeridos(limites);
  const valorResumo = valorValido ?? 0;

  return (
    <>
      <Cartao titulo="Valor da recarga">
        <div className="flex max-w-[520px] flex-col gap-5">
          {sugeridos.length > 0 && (
            <Segmentado
              rotulo="Valores sugeridos"
              className="flex-wrap"
              opcoes={sugeridos.map((centavos) => ({
                valor: String(centavos),
                rotulo: rotuloSugerido(centavos),
              }))}
              valor={valorCentavos === null ? '' : String(valorCentavos)}
              aoMudar={(valor) => {
                mudarValor(Number(valor));
              }}
            />
          )}
          <CampoFormulario rotulo="Ou informe outro valor" erro={erroValor}>
            <EntradaDinheiro
              valorCentavos={valorCentavos}
              aoMudar={mudarValor}
              onBlur={() => {
                if (valorCentavos !== null) definirValidar(true);
              }}
            />
          </CampoFormulario>
          <ResumoValores
            linhas={[
              {
                rotulo: 'Valor da recarga',
                valor: (
                  <span className="num">
                    {valorValido === null ? '—' : formatarDinheiro(valorValido)}
                  </span>
                ),
              },
              {
                rotulo: 'Saldo atual',
                valor: (
                  <span className="num">{formatarDinheiro(carteira.saldoDisponivelCentavos)}</span>
                ),
              },
            ]}
            total={{
              rotulo: 'Saldo após o pagamento',
              valor: (
                <span className="num">
                  {formatarDinheiro(carteira.saldoDisponivelCentavos + valorResumo)}
                </span>
              ),
            }}
          />
          <p className="text-[13px] text-texto-2">{TEXTO_SALDO_SEM_DEVOLUCAO}</p>
          <Botao
            variante="destaque"
            className="self-start"
            icone={<QrCode aria-hidden="true" size={15} />}
            onClick={gerarPix}
          >
            Gerar Pix
          </Botao>
        </div>
      </Cartao>
      <ConfirmacaoAcao
        aberto={confirmando}
        aoMudarAberto={fecharConfirmacao}
        titulo="Confirmar recarga"
        descricao="Vamos gerar um Pix com este valor. O saldo entra assim que o pagamento for confirmado."
        rotuloCancelar="Voltar"
        rotuloConfirmar={recarga.erro === null ? 'Confirmar recarga' : 'Tentar de novo'}
        variante="destaque"
        carregando={recarga.enviando}
        aoConfirmar={confirmar}
      >
        <div className="flex flex-col gap-3">
          <ResumoValores
            linhas={[]}
            total={{
              rotulo: 'Valor da recarga',
              valor: <span className="num">{formatarDinheiro(valorResumo)}</span>,
            }}
          />
          <Aviso tom="alerta">{TEXTO_SALDO_SEM_DEVOLUCAO}</Aviso>
          <AvisoErroRecarga erro={recarga.erro} />
        </div>
      </ConfirmacaoAcao>
    </>
  );
}

/**
 * `/carteira/recarga` (RF05 a RF11): Termos de Uso enquanto a organização não aceitou a
 * versão atual (ADR-002) e, depois, o valor com confirmação e `Idempotency-Key` (ADR-006).
 */
export function PaginaRecarga() {
  const carteira = useObterCarteira({ query: { meta: { erroTratadoNaTela: true } } });
  const termos = useAceitarTermosDaCarteira();
  const [passouPelosTermos, definirPassouPelosTermos] = useState(false);
  const [erroTermos, definirErroTermos] = useState<ErroApi | null>(null);

  const cabecalho = (
    <CabecalhoPagina
      titulo="Adicionar saldo"
      descricao="Escolha o valor da recarga. O pagamento é por Pix."
    />
  );

  if (carteira.isPending) {
    return (
      <>
        {cabecalho}
        <Cartao>
          <Esqueleto linhas={5} rotulo="Carregando a carteira" />
        </Cartao>
      </>
    );
  }

  if (carteira.data === undefined) {
    return (
      <>
        {cabecalho}
        <AvisoErroApi erro={carteira.error} />
      </>
    );
  }

  const dados = carteira.data;
  const aceitos = dados.termos.aceitos;

  return (
    <>
      {cabecalho}
      {(!aceitos || passouPelosTermos) && <Stepper etapas={ETAPAS} atual={aceitos ? 1 : 0} />}
      {aceitos ? (
        <FormularioValor
          carteira={dados}
          aoRecusarTermos={(erro) => {
            definirErroTermos(erro);
          }}
        />
      ) : (
        <PassoTermos
          termos={dados.termos}
          aceitando={termos.aceitando}
          erro={termos.erro ?? erroTermos}
          aoAceitar={(versao) => {
            definirErroTermos(null);
            definirPassouPelosTermos(true);
            termos.aceitar(versao);
          }}
        />
      )}
    </>
  );
}
