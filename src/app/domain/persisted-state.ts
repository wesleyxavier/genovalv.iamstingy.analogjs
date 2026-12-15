import { createCard } from './card-factory';
import {
  ComparisonType,
  CostRule,
  DEFAULT_PAPER_MODE,
  MAX_CARDS,
  MIN_CARDS,
  PaperMode,
  ProductInput,
} from './models';
import { RULES, TYPE_ORDER } from './rules';
import { PersistedState } from './DTOs/persisted-state.dto';

/** Valida/sanitiza o JSON salvo; retorna null se inválido. */
export function parsePersisted(data: unknown): PersistedState | null {
  if (!data || typeof data !== 'object') return null;

  const d = data as Record<string, unknown>;
  const type = d['type'] as ComparisonType;

  if (!TYPE_ORDER.includes(type)) return null;
  if (!Array.isArray(d['cards'])) return null;

  const rule = RULES[type];
  const cards = (d['cards'] as Record<string, unknown>[])
    .slice(0, MAX_CARDS)
    .map((c, i) => mapToCard(c, i, rule, type));

  while (cards.length < MIN_CARDS) {
    cards.push(createCard(nextCardId(cards), rule.defaultUnit));
  }
  // Estado antigo (sem o campo) ou inválido cai em 'camada'.
  const paperMode: PaperMode = d['paperMode'] === 'metro' ? 'metro' : DEFAULT_PAPER_MODE;
  return { type, cards, paperMode };
}

function nextCardId(cards: readonly ProductInput[]): number {
  return Math.max(0, ...cards.map((c) => c.id)) + 1;
}

function mapToCard(
  c: Record<string, unknown>,
  i: number,
  rule: CostRule,
  type: ComparisonType,
): ProductInput {
  return {
    id: typeof c?.['id'] === 'number' ? (c['id'] as number) : i + 1,
    priceCents:
      typeof c?.['priceCents'] === 'number' && c['priceCents'] >= 0
        ? Math.floor(c['priceCents'] as number)
        : 0,
    qty: typeof c?.['qty'] === 'string' ? (c['qty'] as string) : '',
    unit:
      typeof c?.['unit'] === 'string' &&
      (rule.units.some((u) => u.value === c['unit']) || type === 'papel')
        ? (c['unit'] as string)
        : rule.defaultUnit,
    rolls: typeof c?.['rolls'] === 'string' ? (c['rolls'] as string) : '',
    meters: typeof c?.['meters'] === 'string' ? (c['meters'] as string) : '',
    layers: c?.['layers'] === 2 ? 2 : 1,
  };
}
