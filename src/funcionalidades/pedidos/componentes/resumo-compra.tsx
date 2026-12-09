import type { PrecosItensItem } from '@/compartilhado/api/gerado/modelos';
import { nivel as configNivel } from '@/compartilhado/dominio/nivel';
import { Aviso } from '@/compartilhado/ui/aviso';
import { ResumoValores, type LinhaResumo } from '@/compartilhado/ui/resumo-valores';
import { formatarDinheiro } from '@/compartilhado/utilitarios/dinheiro';
import type { AtivacaoWabaCompra } from '../esquemas/esquema-compra';
import { AtalhoRecarga } from '@/compartilhado/ui/atalho-recarga';

export interface PropsResumoCompra {
  item: PrecosItensItem | undefined;
  /** Saldo disponível; `undefined` enquanto carrega ou se a carteira falhar. */
  saldoCentavos: number | undefined;
  ativacaoWaba: AtivacaoWabaCompra | null;
}

function dinheiro(centavos: number) {
  return <span className="num">{formatarDinheiro(centavos)}</span>;
}

/** Linhas de nível, preço e ativação, iguais no resumo e na confirmação (RF06, RF08, RF11). */
export function linhasDaCompra(
  item: PrecosItensItem | undefined,
  ativacaoWaba: AtivacaoWabaCompra | null,
): LinhaResumo[] {
  const linhas: LinhaResumo[] = [
    { rotulo: 'Nível', valor: item === undefined ? '—' : configNivel[item.nivel].rotulo },
  ];
  if (ativacaoWaba !== null) {
    linhas.push({ rotulo: 'Ativar na WABA', valor: ativacaoWaba.nomeExibicao });
  }
  return linhas;
}

/**
 * "Resumo da compra" (RF06): nível, preço, saldo atual e saldo após; com saldo negativo
 * depois da compra, avisa quanto falta e como recarregar antes de qualquer envio.
 */
export function ResumoCompra({ item, saldoCentavos, ativacaoWaba }: PropsResumoCompra) {
  const preco = item?.precoCentavos ?? null;
  const saldoApos =
    preco !== null && saldoCentavos !== undefined ? saldoCentavos - preco : undefined;
  const linhas: LinhaResumo[] = [
    ...linhasDaCompra(item, ativacaoWaba),
    { rotulo: 'Preço', valor: preco === null ? '—' : dinheiro(preco) },
    { rotulo: 'Saldo atual', valor: saldoCentavos === undefined ? '—' : dinheiro(saldoCentavos) },
  ];
  return (
    <div className="flex flex-col gap-4">
      <ResumoValores
        linhas={linhas}
        total={{
          rotulo: 'Saldo após a compra',
          valor: saldoApos === undefined ? '—' : dinheiro(saldoApos),
        }}
      />
      {saldoApos !== undefined && saldoApos < 0 && (
        <Aviso tom="alerta" titulo="Saldo insuficiente" acao={<AtalhoRecarga />}>
          Faltam <span className="num">{formatarDinheiro(-saldoApos)}</span> para esta compra.
        </Aviso>
      )}
    </div>
  );
}
