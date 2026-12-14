import { createMeasureRule } from './measure.rule';

export const unidadeRule = createMeasureRule({
  type: 'unidade',
  label: 'Unidade',
  units: [{ value: 'un', label: 'un', perBase: 1 }],
  defaultUnit: 'un',
  baseSuffix: '/un',
  subSuffix: null,
});
