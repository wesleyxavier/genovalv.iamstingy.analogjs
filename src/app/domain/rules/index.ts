import { ComparisonType, CostRule } from '../models';
import { comprimentoRule } from './comprimento.rule';
import { liquidoRule } from './liquido.rule';
import { papelRule } from './papel.rule';
import { pesoRule } from './peso.rule';
import { unidadeRule } from './unidade.rule';

/** Registro de regras: novo tipo = nova regra aqui, sem mexer na tela. */
export const RULES: Record<ComparisonType, CostRule> = {
  peso: pesoRule,
  liquido: liquidoRule,
  unidade: unidadeRule,
  papel: papelRule,
  comprimento: comprimentoRule,
};

export const TYPE_ORDER: ComparisonType[] = ['peso', 'liquido', 'unidade', 'papel', 'comprimento'];
