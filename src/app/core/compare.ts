import { D } from './decimal';
import { RULES } from './rules';
import {
  CardResult,
  ComparisonResult,
  ComparisonType,
  MAX_CARDS,
  MIN_CARDS,
  ProductInput,
  RuleOptions,
  TIE_THRESHOLD_PCT,
} from './models';

export const TYPE_MISMATCH_MESSAGE =
  'Compare peso com peso, ou papel higiênico com papel higiênico.';

/** RN08: retorna a mensagem de aviso se houver tipos diferentes; senão null. */
export function checkTypeCompatibility(types: ComparisonType[]): string | null {
  return new Set(types).size > 1 ? TYPE_MISMATCH_MESSAGE : null;
}

/**
 * RN04/05/06/07: ranking dos cartões completos pelo custo primário (menor vence).
 * A ordem do resultado é a mesma dos cartões (nunca reordena); a posição é só um número.
 */
export function compare(
  type: ComparisonType,
  cards: ProductInput[],
  options?: RuleOptions,
): ComparisonResult {
  const rule = RULES[type];
  const costs = cards.map((c) => rule.compute(c, options));
  const completeIdx = costs.flatMap((c, i) => (c ? [i] : []));
  const ready = completeIdx.length >= MIN_CARDS;

  const results: CardResult[] = cards.map((c) => ({
    id: c.id,
    status: 'pending',
    position: null,
    cost: null,
    diffPct: null,
  }));

  if (!ready) return { ready, completeCount: completeIdx.length, cards: results };

  // Ordenação estável: empates exatos mantêm a ordem dos cartões.
  const sorted = [...completeIdx].sort((a, b) => {
    const ca = costs[a]!.primary.value;
    const cb = costs[b]!.primary.value;
    return ca.cmp(cb) || a - b;
  });
  const winnerCost = costs[sorted[0]]!.primary.value;
  const tieLimit = new D(TIE_THRESHOLD_PCT);

  sorted.forEach((idx, pos) => {
    const cost = costs[idx]!;
    const diff = cost.primary.value.sub(winnerCost).div(winnerCost).mul(100);
    results[idx] = {
      id: cards[idx].id,
      cost,
      position: pos + 1,
      diffPct: diff,
      status: pos === 0 ? 'winner' : diff.lt(tieLimit) ? 'tie' : 'worse',
    };
  });

  return { ready, completeCount: completeIdx.length, cards: results };
}

export function canAddCard(count: number): boolean {
  return count < MAX_CARDS;
}

export function canRemoveCard(index: number, count: number): boolean {
  return index >= MIN_CARDS && count > MIN_CARDS;
}
