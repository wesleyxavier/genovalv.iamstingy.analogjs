import { describe, expect, it } from 'vitest';
import { formatCostLine } from './format';
import { RULES } from './rules';
import { papelRule, totalMeters } from './rules/papel.rule';
import { card } from './test-helpers';

const fmt = (c: ReturnType<typeof RULES.peso.compute>) => c && formatCostLine(c.primary);

describe('RN01 normalização', () => {
  it('g vira kg: R$ 8,33 por 700 g = R$ 11,90/kg', () => {
    expect(fmt(RULES.peso.compute(card({ priceCents: 833, qty: '700', unit: 'g' })))).toBe('R$ 11,90/kg');
  });
  it('kg direto', () => {
    expect(fmt(RULES.peso.compute(card({ priceCents: 1190, qty: '1', unit: 'kg' })))).toBe('R$ 11,90/kg');
    expect(fmt(RULES.peso.compute(card({ priceCents: 1785, qty: '1,5', unit: 'kg' })))).toBe('R$ 11,90/kg');
  });
  it('ml vira L', () => {
    expect(fmt(RULES.liquido.compute(card({ priceCents: 500, qty: '500', unit: 'ml' })))).toBe('R$ 10,00/L');
    expect(fmt(RULES.liquido.compute(card({ priceCents: 1000, qty: '2', unit: 'L' })))).toBe('R$ 5,00/L');
  });
  it('unidade: R$/un e dúzia', () => {
    expect(fmt(RULES.unidade.compute(card({ priceCents: 1200, qty: '6', unit: 'un' })))).toBe('R$ 2,00/un');
    expect(fmt(RULES.unidade.compute(card({ priceCents: 1200, qty: '1', unit: 'dúzia' })))).toBe('R$ 1,00/un');
  });
});

describe('RN02 custo por 100 g / 100 ml abaixo de 1 kg / 1 L', () => {
  it('peso < 1 kg mostra /100g', () => {
    const c = RULES.peso.compute(card({ priceCents: 833, qty: '700', unit: 'g' }))!;
    expect(formatCostLine(c.secondary!)).toBe('R$ 1,19/100g');
  });
  it('peso >= 1 kg não mostra', () => {
    expect(RULES.peso.compute(card({ priceCents: 1000, qty: '1000', unit: 'g' }))!.secondary).toBeNull();
    expect(RULES.peso.compute(card({ priceCents: 1000, qty: '1,5', unit: 'kg' }))!.secondary).toBeNull();
  });
  it('0,5 kg conta como abaixo de 1 kg', () => {
    const c = RULES.peso.compute(card({ priceCents: 500, qty: '0,5', unit: 'kg' }))!;
    expect(formatCostLine(c.secondary!)).toBe('R$ 1,00/100g');
  });
  it('líquido < 1 L mostra /100ml', () => {
    const c = RULES.liquido.compute(card({ priceCents: 500, qty: '500', unit: 'ml' }))!;
    expect(formatCostLine(c.secondary!)).toBe('R$ 1,00/100ml');
    expect(RULES.liquido.compute(card({ priceCents: 500, qty: '1', unit: 'L' }))!.secondary).toBeNull();
  });
  it('unidade nunca mostra secundário', () => {
    expect(RULES.unidade.compute(card({ priceCents: 500, qty: '1', unit: 'un' }))!.secondary).toBeNull();
  });
});

describe('comprimento', () => {
  it('cm vira m: R$ 1,19 por 100 cm = R$ 1,19/m', () => {
    expect(fmt(RULES.comprimento.compute(card({ priceCents: 119, qty: '100', unit: 'cm' })))).toBe('R$ 1,19/m');
    expect(fmt(RULES.comprimento.compute(card({ priceCents: 119, qty: '1', unit: 'm' })))).toBe('R$ 1,19/m');
  });
  it('R$ 0,50 por 25 cm = R$ 2,00/m', () => {
    expect(fmt(RULES.comprimento.compute(card({ priceCents: 50, qty: '25', unit: 'cm' })))).toBe('R$ 2,00/m');
  });
  it('mostra sempre R$/100 m', () => {
    const c = RULES.comprimento.compute(card({ priceCents: 1200, qty: '50', unit: 'm' }))!;
    expect(formatCostLine(c.primary)).toBe('R$ 0,24/m');
    expect(formatCostLine(c.secondary!)).toBe('R$ 24,00/100 m');
    const d = RULES.comprimento.compute(card({ priceCents: 119, qty: '1,5', unit: 'm' }))!;
    expect(formatCostLine(d.secondary!)).toBe('R$ 79,33/100 m');
  });
  it('padrão m, unidades cm e m, incompletos null', () => {
    expect(RULES.comprimento.defaultUnit).toBe('m');
    expect(RULES.comprimento.units.map((u) => u.value)).toEqual(['cm', 'm']);
    expect(RULES.comprimento.compute(card({ priceCents: 0, qty: '5', unit: 'm' }))).toBeNull();
    expect(RULES.comprimento.compute(card({ priceCents: 100, qty: '0', unit: 'm' }))).toBeNull();
    expect(RULES.comprimento.compute(card({ priceCents: 100, qty: '', unit: 'm' }))).toBeNull();
  });
  it('exatidão: R$ 0,03 por 0,3 m = 0,1/m', () => {
    expect(RULES.comprimento.compute(card({ priceCents: 3, qty: '0,3', unit: 'm' }))!.primary.value.toString()).toBe('0.1');
  });
});

describe('RN07 dados incompletos', () => {
  it('sem preço ou qtd <= 0 retorna null', () => {
    expect(RULES.peso.compute(card({ priceCents: 0, qty: '1' }))).toBeNull();
    expect(RULES.peso.compute(card({ priceCents: 100, qty: '' }))).toBeNull();
    expect(RULES.peso.compute(card({ priceCents: 100, qty: '0' }))).toBeNull();
    expect(RULES.peso.compute(card({ priceCents: 100, qty: '0,0' }))).toBeNull();
    expect(RULES.unidade.compute(card({ priceCents: 100, qty: '0', unit: 'un' }))).toBeNull();
  });
  it('papel: sem metros ou sem preço', () => {
    expect(papelRule.compute(card({ priceCents: 1000, rolls: '4', meters: '' }))).toBeNull();
    expect(papelRule.compute(card({ priceCents: 1000, rolls: '4', meters: '0' }))).toBeNull();
    expect(papelRule.compute(card({ priceCents: 0, rolls: '4', meters: '30' }))).toBeNull();
    expect(papelRule.compute(card({ priceCents: 1000, rolls: '0', meters: '30' }))).toBeNull();
  });
});

describe('RN09 aritmética exata', () => {
  it('0,1 + 0,2 não vaza ponto flutuante: R$ 0,30 por 3 un = 0,10 exato', () => {
    const c = RULES.unidade.compute(card({ priceCents: 30, qty: '3', unit: 'un' }))!;
    expect(c.primary.value.toString()).toBe('0.1');
  });
  it('R$ 0,03 por 0,3 kg = 0,10/kg exato', () => {
    const c = RULES.peso.compute(card({ priceCents: 3, qty: '0,3', unit: 'kg' }))!;
    expect(c.primary.value.toString()).toBe('0.1');
  });
});

describe('papel higiênico (RN10)', () => {
  it('rolos vazio vale 1', () => {
    expect(totalMeters(card({ rolls: '', meters: '30' }))!.toString()).toBe('30');
  });
  it('metragem total = rolos x metros', () => {
    expect(totalMeters(card({ rolls: '12', meters: '30' }))!.toString()).toBe('360');
  });
  it('exemplo do PRD: A simples 6,08 / B dupla 3,31 por 100 m de camada', () => {
    const a = papelRule.compute(card({ priceCents: 2190, rolls: '12', meters: '30', layers: 1 }))!;
    const b = papelRule.compute(card({ priceCents: 1590, rolls: '4', meters: '60', layers: 2 }))!;
    expect(formatCostLine(a.primary)).toBe('R$ 6,08/100 m de camada');
    expect(formatCostLine(a.secondary!)).toBe('R$ 6,08/100 m');
    expect(formatCostLine(b.primary)).toBe('R$ 3,31/100 m de camada');
    expect(formatCostLine(b.secondary!)).toBe('R$ 6,63/100 m');
  });
});
