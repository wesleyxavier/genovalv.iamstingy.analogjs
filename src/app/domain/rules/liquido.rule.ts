import { createMeasureRule } from './measure.rule';

export const liquidoRule = createMeasureRule({
  type: 'liquido',
  label: 'Líquido',
  units: [
    { value: 'ml', label: 'ml', perBase: 1000 },
    { value: 'L', label: 'L', perBase: 1 },
  ],
  defaultUnit: 'ml',
  baseSuffix: '/L',
  subSuffix: '/100ml',
});
