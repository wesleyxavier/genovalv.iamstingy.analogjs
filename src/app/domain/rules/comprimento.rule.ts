import { createMeasureRule } from './measure.rule';

export const comprimentoRule = createMeasureRule({
  type: 'comprimento',
  label: 'Comprimento',
  units: [
    { value: 'cm', label: 'cm', perBase: 100 },
    { value: 'm', label: 'm', perBase: 1 },
  ],
  defaultUnit: 'm',
  baseSuffix: '/m',
  subSuffix: null,
  // Sempre mostra também R$/100 m (= R$/m x 100).
  alwaysSecondary: { multiplier: 100, suffix: '/100 m' },
});
