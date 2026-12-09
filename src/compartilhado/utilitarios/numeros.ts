const percentual = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const percentualUmaCasa = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const inteiro = new Intl.NumberFormat('pt-BR');

/** Pontos-base (1/100 de 1%) para percentual com duas casas: 5088 -> "50,88%". */
export function formatarPontosBase(pontosBase: number): string {
  return `${percentual.format(pontosBase / 100)}%`;
}

/** Percentual já em 0 a 100 com uma casa: 88 -> "88,0%". */
export function formatarPercentual(valor: number): string {
  return `${percentualUmaCasa.format(valor)}%`;
}

/** Quantidade com separador de milhar: 1100 -> "1.100". */
export function formatarQuantidade(valor: number): string {
  return inteiro.format(valor);
}

/** Duração em segundos, curta: 45 -> "45 s"; 72 -> "1 min 12 s"; 3900 -> "1 h 5 min". */
export function formatarDuracao(segundos: number): string {
  const total = Math.max(0, Math.round(segundos));
  if (total < 60) return `${total} s`;
  if (total < 3600) {
    const resto = total % 60;
    return resto === 0
      ? `${Math.floor(total / 60)} min`
      : `${Math.floor(total / 60)} min ${resto} s`;
  }
  const minutos = Math.floor((total % 3600) / 60);
  return minutos === 0
    ? `${Math.floor(total / 3600)} h`
    : `${Math.floor(total / 3600)} h ${minutos} min`;
}

const duasCasas = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Centavos de outra moeda com o código na frente: (2500, "USD") -> "USD 25,00". */
export function formatarMoedaEstrangeira(centavos: number, moeda: string | null): string {
  const valor = duasCasas.format(centavos / 100);
  return moeda === null || moeda === '' ? valor : `${moeda} ${valor}`;
}
