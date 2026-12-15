import { Dec } from './decimal';
import { CostLine } from './models';
import { formatBRL, formatNumber } from './money';

/** "R$ 11,90/kg" */
export function formatCostLine(line: CostLine): string {
  return `${formatBRL(line.value)}${line.suffix}`;
}

/** "+5,9%" (1 casa decimal, só na exibição) */
export function formatDiffPct(pct: Dec): string {
  return `+${formatNumber(pct, 1)}%`;
}

const ORDINAL_LABELS = 'ABCDEFGHIJKLMNOPQRST';

/** "Produto A" ... "Produto T" */
export function productLabel(index: number): string {
  return `Produto ${ORDINAL_LABELS[index] ?? index + 1}`;
}
