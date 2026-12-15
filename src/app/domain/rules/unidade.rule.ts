import { createMeasureRule } from './measure.rule';

export const unidadeRule = createMeasureRule({
  type: 'unidade',
  label: 'Unidade',
  units: [
    { value: 'un', label: 'un', perBase: 1 },
    { value: 'dúzia', label: 'dúzia', unitsPerBase: 12 },
  ],
  defaultUnit: 'un',
  baseSuffix: '/un',
  subSuffix: null,
});
