import { useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { ErroApi } from '@/compartilhado/api/erro-api';
import {
  getObterCotacaoDolarPlataformaQueryKey,
  useAtualizarCotacaoDolarPlataforma,
  useObterCotacaoDolarPlataforma,
} from '@/compartilhado/api/gerado/hooks/plataforma/plataforma';
import type { CotacaoDolarPlataforma } from '@/compartilhado/api/gerado/modelos';
import { Aviso } from '@/compartilhado/ui/aviso';
import { AvisoErroApi } from '@/compartilhado/ui/aviso-erro-api';
import { Botao } from '@/compartilhado/ui/botao';
import { CampoFormulario } from '@/compartilhado/ui/campo-formulario';
import { Cartao } from '@/compartilhado/ui/cartao';
import { ConfirmacaoAcao } from '@/compartilhado/ui/confirmacao-acao';
import { Entrada } from '@/compartilhado/ui/entrada';
import { Esqueleto } from '@/compartilhado/ui/esqueleto';
import { ListaChaveValor } from '@/compartilhado/ui/lista-chave-valor';
import { ResumoValores } from '@/compartilhado/ui/resumo-valores';
import { exibirToast } from '@/compartilhado/ui/toast';
import { formatarData } from '@/compartilhado/utilitarios/datas';
import {
  corpoCotacao,
  criarEsquemaCotacao,
  formatarCotacao,
  type ValoresCotacao,
} from '../esquemas/cotacao';
import { AvisoErroPlataforma } from './aviso-erro-plataforma';

/** Cotação recusada pela API: o `detail` vai para o campo do valor (RF18). */
export const CODIGO_COTACAO_INVALIDA = 'PLATAFORMA_COTACAO_INVALIDA';

const ROTULO_ORIGEM = {
  REGISTRADA: 'Registrada na plataforma',
  AMBIENTE: 'Configuração do servidor',
} as const satisfies Record<CotacaoDolarPlataforma['origem'], string>;

/** "2026-12-03" -> "03/12/2026" (a data de referência não tem hora). */
function formatarDia(dia: string): string {
  return formatarData(`${dia}T12:00:00Z`);
}

const VAZIO: ValoresCotacao = { valor: '', referenciaEm: '' };

/**
 * Cotação do dólar (RF15, RF17, RF18, ADR-004): valor atual, data de referência e origem;
 * o Super Admin informa um valor de 1 a 20 com até 4 casas e confirma antes do `PUT`.
 */
export function CartaoCotacao({ editavel }: { editavel: boolean }) {
  const idFormulario = useId();
  const queryClient = useQueryClient();
  const cotacao = useObterCotacaoDolarPlataforma({ query: { meta: { erroTratadoNaTela: true } } });
  const atualizar = useAtualizarCotacaoDolarPlataforma({
    mutation: { meta: { erroTratadoNaTela: true } },
  });
  const [valores, definirValores] = useState<ValoresCotacao>(VAZIO);
  const [validar, definirValidar] = useState(false);
  const [confirmando, definirConfirmando] = useState(false);
  const [erroApi, definirErroApi] = useState<unknown>(null);

  const validacao = criarEsquemaCotacao().safeParse(valores);
  const errosLocais = validar && !validacao.success ? validacao.error.issues : [];
  const erroValorApi =
    erroApi instanceof ErroApi &&
    (erroApi.codigo === CODIGO_COTACAO_INVALIDA || erroApi.errosPorCampo.valor !== undefined)
      ? (erroApi.errosPorCampo.valor ?? erroApi.detail)
      : undefined;
  const erroValor =
    errosLocais.find((problema) => problema.path[0] === 'valor')?.message ?? erroValorApi;
  const erroReferencia =
    errosLocais.find((problema) => problema.path[0] === 'referenciaEm')?.message ??
    (erroApi instanceof ErroApi ? erroApi.errosPorCampo.referenciaEm : undefined);
  const erroGeral =
    erroApi !== null && erroValorApi === undefined && erroReferencia === undefined ? erroApi : null;

  function mudar(campo: keyof ValoresCotacao, valor: string) {
    definirValores((atuais) => ({ ...atuais, [campo]: valor }));
    definirErroApi(null);
  }

  function continuar() {
    definirValidar(true);
    if (validacao.success) definirConfirmando(true);
  }

  function confirmar() {
    if (!validacao.success) return;
    atualizar.mutate(
      { data: corpoCotacao(validacao.data) },
      {
        onSuccess: (nova) => {
          queryClient.setQueryData(getObterCotacaoDolarPlataformaQueryKey(), nova);
          definirValores(VAZIO);
          definirValidar(false);
          definirConfirmando(false);
          exibirToast({ tom: 'sucesso', titulo: 'Cotação atualizada' });
        },
        onError: (erro) => {
          definirErroApi(erro);
          definirConfirmando(false);
        },
      },
    );
  }

  const atual = cotacao.data;

  return (
    <Cartao titulo="Cotação do dólar" subtitulo="Usada para converter o custo dos provedores.">
      {cotacao.isPending ? (
        <Esqueleto linhas={3} rotulo="Carregando a cotação" />
      ) : cotacao.isError ? (
        <AvisoErroPlataforma erro={cotacao.error} />
      ) : (
        <div className="flex flex-col gap-5">
          {cotacao.data.desatualizada && (
            <Aviso tom="alerta">A cotação do dólar está desatualizada.</Aviso>
          )}
          <ListaChaveValor
            itens={[
              {
                chave: 'Valor atual',
                valor: <span className="num">R$ {formatarCotacao(cotacao.data.valor)}</span>,
              },
              { chave: 'Referência', valor: formatarDia(cotacao.data.referenciaEm) },
              { chave: 'Origem', valor: ROTULO_ORIGEM[cotacao.data.origem] },
            ]}
          />
          {editavel && (
            <form
              id={idFormulario}
              noValidate
              className="flex flex-wrap items-start gap-3"
              onSubmit={(evento) => {
                evento.preventDefault();
                continuar();
              }}
            >
              <AvisoErroApi erro={erroGeral} />
              <CampoFormulario
                rotulo="Nova cotação"
                dica="Reais por dólar, até 4 casas (ex.: 5,4321)."
                erro={erroValor}
                className="w-[220px]"
              >
                <Entrada
                  inputMode="decimal"
                  autoComplete="off"
                  value={valores.valor}
                  onChange={(evento) => {
                    mudar('valor', evento.target.value);
                  }}
                />
              </CampoFormulario>
              <CampoFormulario
                rotulo="Data de referência"
                erro={erroReferencia}
                className="w-[200px]"
              >
                <Entrada
                  type="date"
                  value={valores.referenciaEm}
                  onChange={(evento) => {
                    mudar('referenciaEm', evento.target.value);
                  }}
                />
              </CampoFormulario>
              <Botao type="submit" variante="primario" className="mt-[26px]">
                Salvar cotação
              </Botao>
            </form>
          )}
        </div>
      )}
      <ConfirmacaoAcao
        aberto={confirmando}
        aoMudarAberto={(aberto) => {
          if (!aberto) definirConfirmando(false);
        }}
        titulo="Confirmar nova cotação"
        descricao="A cotação vale na hora para converter o custo dos provedores."
        rotuloConfirmar="Salvar cotação"
        variante="destaque"
        carregando={atualizar.isPending}
        aoConfirmar={confirmar}
      >
        <ResumoValores
          linhas={[
            {
              rotulo: 'Cotação atual',
              valor: atual === undefined ? '—' : `R$ ${formatarCotacao(atual.valor)}`,
            },
            {
              rotulo: 'Referência',
              valor: valores.referenciaEm === '' ? '—' : formatarDia(valores.referenciaEm),
            },
          ]}
          total={{ rotulo: 'Nova cotação', valor: `R$ ${valores.valor.trim()}` }}
        />
      </ConfirmacaoAcao>
    </Cartao>
  );
}
