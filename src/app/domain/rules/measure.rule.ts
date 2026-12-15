import { D, parseDecimal } from '../decimal';
import { centsToDecimal } from '../money';
import { ComparisonType, Cost, CostRule, ProductInput, UnitOption } from '../models';

interface MeasureUnit extends UnitOption {
  /** Quantas unidades desta cabem na unidade-base (g -> 1000 por kg). */
  perBase?: number;
  /** Quantas unidades-base cabem nesta unidade (dúzia -> 12 por un). */
  unitsPerBase?: number;
}

interface MeasureConfig {
  type: ComparisonType;
  label: string;
  units: MeasureUnit[];
  defaultUnit: string;
  baseSuffix: string; // '/kg'
  subSuffix: string | null; // '/100g' (exibido quando < 1 unidade-base)
  /** Secundário exibido sempre (ex.: R$/100 m = R$/m x 100). Tem precedência sobre subSuffix. */
  alwaysSecondary?: { multiplier: number; suffix: string };
}

/** Regra genérica de preço por unidade-base (peso, líquido, unidade). */
export function createMeasureRule(cfg: MeasureConfig): CostRule {
  const unitOf = (unit: string) => cfg.units.find((u) => u.value === unit) ?? null;

  return {
    type: cfg.type,
    label: cfg.label,
    units: cfg.units.map(({ value, label }) => ({ value, label })),
    defaultUnit: cfg.defaultUnit,

    isComplete(input: ProductInput): boolean {
      const qty = parseDecimal(input.qty);
      return input.priceCents > 0 && qty !== null && qty.gt(0) && unitOf(input.unit) !== null;
    },

    compute(input: ProductInput): Cost | null {
      if (!this.isComplete(input)) return null;
      const qty = parseDecimal(input.qty)!;
      const unit = unitOf(input.unit)!;
      const price = centsToDecimal(input.priceCents);
      // RN01: custo = preço / (qty / perBase) ou preço / (qty * unitsPerBase).
      const cost = unit.unitsPerBase
        ? price.div(qty.mul(unit.unitsPerBase))
        : price.mul(unit.perBase!).div(qty);
      const belowOneBase = unit.unitsPerBase
        ? qty.mul(unit.unitsPerBase).lt(1)
        : qty.lt(unit.perBase!);
      const always = cfg.alwaysSecondary;
      if (always) {
        return {
          primary: { value: cost, suffix: cfg.baseSuffix },
          secondary: { value: cost.mul(always.multiplier), suffix: always.suffix },
        };
      }
      return {
        primary: { value: cost, suffix: cfg.baseSuffix },
        // RN02: abaixo de 1 kg / 1 L mostra também o custo por 100 g / 100 ml.
        secondary:
          cfg.subSuffix && belowOneBase ? { value: cost.div(10), suffix: cfg.subSuffix } : null,
      };
    },
  };
}
