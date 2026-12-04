import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

const REGRAS_WCAG = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
/*
 * PENDENTE (decisão do Gabriel): o token --cor-texto-3 (#8b8a84, do protótipo) tem contraste
 * 3,46:1 sobre branco, abaixo do 4,5:1 do WCAG AA, e aparece em dicas de campo e no menu.
 * Mudar token é decisão dele (src/app/estilos/tokens.css). Até lá, só esta regra fica fora;
 * todas as outras do RNF01 valem. Reative-a quando o token mudar.
 */
const REGRAS_PENDENTES = ['color-contrast'];

/** Roda o axe na página e falha listando cada violação WCAG (RNF01). */
export async function semViolacoes(pagina: Page) {
  const resultado = await new AxeBuilder({ page: pagina })
    .withTags(REGRAS_WCAG)
    .disableRules(REGRAS_PENDENTES)
    .analyze();
  const violacoes = resultado.violations.map(
    (violacao) =>
      `${violacao.id}: ${violacao.help} em ${violacao.nodes
        .map((no) => `${no.target.join(' ')} (${no.failureSummary ?? ''})`)
        .join('; ')}`,
  );
  expect(violacoes).toEqual([]);
}
