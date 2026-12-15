import { createMeasureRule } from './measure.rule';

export const pesoRule = createMeasureRule({
  type: 'peso',
  label: 'Peso',
  units: [
    { value: 'g', label: 'g', perBase: 1000 },
    { value: 'kg', label: 'kg', perBase: 1 },
  ],
  defaultUnit: 'g',
  baseSuffix: '/kg',
  subSuffix: '/100g',
});
