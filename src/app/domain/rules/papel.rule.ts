import { D, Dec, parseDecimal } from '../decimal';
import { centsToDecimal } from '../money';
import { Cost, CostRule, DEFAULT_PAPER_MODE, ProductInput, RuleOptions } from '../models';

/** RN10: rolos vazio vale 1. Retorna null se inválido (<= 0 ou texto ruim). */
export function rollsOf(input: ProductInput): Dec | null {
  if (input.rolls.trim() === '') return new D(1);
  const r = parseDecimal(input.rolls);
  return r !== null && r.gt(0) ? r : null;
}

/** metragem total = rolos x metros por rolo */
export function totalMeters(input: ProductInput): Dec | null {
  const rolls = rollsOf(input);
  const meters = parseDecimal(input.meters);
  if (rolls === null || meters === null || meters.lte(0)) return null;
  return rolls.mul(meters);
}

export const papelRule: CostRule = {
  type: 'papel',
  label: 'Papel hig.',
  units: [],
  defaultUnit: 'm',

  isComplete(input: ProductInput): boolean {
    return input.priceCents > 0 && totalMeters(input) !== null;
  },

  compute(input: ProductInput, options?: RuleOptions): Cost | null {
    const total = totalMeters(input);
    if (input.priceCents <= 0 || total === null) return null;
    const price = centsToDecimal(input.priceCents);
    const per100m = price.mul(100).div(total);
    const per100mLayer = price.mul(100).div(total.mul(input.layers));
    const layerLine = { value: per100mLayer, suffix: '/100 m de camada' };
    const meterLine = { value: per100m, suffix: '/100 m' };
    // O modo define só qual valor é o primário (ranking/selo); os dois são sempre exibidos.
    return (options?.paperMode ?? DEFAULT_PAPER_MODE) === 'metro'
      ? { primary: meterLine, secondary: layerLine }
      : { primary: layerLine, secondary: meterLine };
  },
};
