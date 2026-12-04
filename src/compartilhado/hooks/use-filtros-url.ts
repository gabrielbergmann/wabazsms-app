import { useSearchParams } from 'react-router';
import { z } from 'zod';

type Bruto = Record<string, string | string[]>;

function lerParametros(parametros: URLSearchParams): Bruto {
  const bruto: Bruto = {};
  for (const chave of new Set(parametros.keys())) {
    const valores = parametros.getAll(chave);
    bruto[chave] = valores.length > 1 ? valores : (valores[0] ?? '');
  }
  return bruto;
}

function vazio(valor: unknown): boolean {
  return (
    valor === undefined ||
    valor === null ||
    valor === '' ||
    (Array.isArray(valor) && valor.length === 0)
  );
}

/** Campo de lista na URL (`?status=a&status=b`): aceita um valor, vários ou nenhum. */
export function listaDaUrl() {
  return z.preprocess(
    (valor: unknown): unknown =>
      valor === undefined ? [] : Array.isArray(valor) ? valor : [valor],
    z.array(z.string()),
  );
}

/**
 * Filtros, ordenação e página guardados na URL, validados por um esquema Zod (cada campo
 * com `.catch()` ou `.default()`, para URL inválida virar o padrão). Mudar qualquer
 * filtro volta para a página 1, a menos que a própria `pagina` venha no pedido.
 */
export function useFiltrosUrl<Esquema extends z.ZodObject>(esquema: Esquema) {
  const [parametros, definirParametros] = useSearchParams();
  const filtros: z.output<Esquema> = esquema.parse(lerParametros(parametros));

  function definirFiltros(parcial: Partial<z.output<Esquema>>) {
    const proximos: Record<string, unknown> = { ...filtros, ...parcial };
    if (!('pagina' in parcial) && 'pagina' in proximos) delete proximos.pagina;
    const padrao: Record<string, unknown> = esquema.parse({});
    const novos = new URLSearchParams();
    for (const [chave, valor] of Object.entries(proximos)) {
      if (vazio(valor) || JSON.stringify(valor) === JSON.stringify(padrao[chave])) continue;
      for (const item of Array.isArray(valor) ? valor : [valor]) {
        novos.append(chave, String(item));
      }
    }
    definirParametros(novos, { replace: true });
  }

  return [filtros, definirFiltros] as const;
}
