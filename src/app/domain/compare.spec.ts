import { describe, expect, it } from 'vitest';
import { canAddCard, canRemoveCard, checkTypeCompatibility, compare, TYPE_MISMATCH_MESSAGE } from './compare';
import { formatCostLine, formatDiffPct, productLabel } from './format';
import { MAX_CARDS } from './models';
import { card } from './test-helpers';

describe('ranking (RN04) e diferença (RN05)', () => {
  it('menor custo vence; posições seguem custo; ordem dos cartões não muda', () => {
    const cards = [
      card({ priceCents: 1000, qty: '1', unit: 'kg' }), // 10,00
      card({ priceCents: 833, qty: '1', unit: 'kg' }), // 8,33 vence
      card({ priceCents: 900, qty: '1', unit: 'kg' }), // 9,00
    ];
    const r = compare('peso', cards);
    expect(r.ready).toBe(true);
    expect(r.cards.map((c) => c.id)).toEqual(cards.map((c) => c.id));
    expect(r.cards.map((c) => c.position)).toEqual([3, 1, 2]);
    expect(r.cards.map((c) => c.status)).toEqual(['worse', 'winner', 'worse']);
  });

  it('diferença % com 1 casa: 10,00 vs 9,44 => +5,9%', () => {
    const r = compare('peso', [
      card({ priceCents: 944, qty: '1', unit: 'kg' }),
      card({ priceCents: 1000, qty: '1', unit: 'kg' }),
    ]);
    expect(formatDiffPct(r.cards[1].diffPct!)).toBe('+5,9%');
    expect(r.cards[0].diffPct!.toString()).toBe('0');
  });

  it('compara embalagens diferentes (700 g vs 1 kg)', () => {
    const r = compare('peso', [
      card({ priceCents: 833, qty: '700', unit: 'g' }), // 11,90/kg
      card({ priceCents: 1200, qty: '1', unit: 'kg' }), // 12,00/kg
    ]);
    expect(r.cards[0].status).toBe('winner');
    expect(r.cards[1].status).toBe('tie'); // +0,84%
  });

  it('percentual usa valor não arredondado (RN09)', () => {
    // 10,00 vs 10,0999.. nunca arredonda antes de comparar
    const r = compare('peso', [
      card({ priceCents: 100000, qty: '10000', unit: 'g' }), // 10,00/kg
      card({ priceCents: 101, qty: '10', unit: 'g' }), // 10,10/kg
    ]);
    expect(formatDiffPct(r.cards[1].diffPct!)).toBe('+1,0%');
    expect(r.cards[1].status).toBe('worse'); // 1,0% exato não é < 1%
  });
});

describe('RN06 empate', () => {
  it('diferença < 1% => EMPATADO', () => {
    const r = compare('unidade', [
      card({ priceCents: 10000, qty: '100', unit: 'un' }), // 1,00
      card({ priceCents: 10099, qty: '100', unit: 'un' }), // +0,99%
    ]);
    expect(r.cards[1].status).toBe('tie');
  });
  it('exatamente 1% não é empate', () => {
    const r = compare('unidade', [
      card({ priceCents: 10000, qty: '100', unit: 'un' }),
      card({ priceCents: 10100, qty: '100', unit: 'un' }),
    ]);
    expect(r.cards[1].status).toBe('worse');
  });
  it('custos idênticos: o primeiro cartão é o vencedor, o outro empata', () => {
    const r = compare('peso', [
      card({ priceCents: 1000, qty: '1', unit: 'kg' }),
      card({ priceCents: 500, qty: '500', unit: 'g' }),
    ]);
    expect(r.cards.map((c) => c.status)).toEqual(['winner', 'tie']);
    expect(r.cards.map((c) => c.position)).toEqual([1, 2]);
  });
});

describe('RN07 incompletos', () => {
  it('só aparece resultado com >= 2 cartões completos', () => {
    const r = compare('peso', [card({ priceCents: 1000, qty: '1', unit: 'kg' }), card()]);
    expect(r.ready).toBe(false);
    expect(r.completeCount).toBe(1);
    expect(r.cards.every((c) => c.status === 'pending' && c.cost === null)).toBe(true);
  });
  it('incompleto fica fora do ranking e sem posição', () => {
    const r = compare('peso', [
      card({ priceCents: 1000, qty: '1', unit: 'kg' }),
      card({ priceCents: 500 }), // sem qtd
      card({ priceCents: 800, qty: '1', unit: 'kg' }),
    ]);
    expect(r.ready).toBe(true);
    expect(r.cards[1].status).toBe('pending');
    expect(r.cards[1].position).toBeNull();
    expect(r.cards.map((c) => c.position)).toEqual([2, null, 1]);
  });
  it('3 cartões, 1 vazio: mais barato dos completos vence', () => {
    const r = compare('unidade', [card(), card({ priceCents: 200, qty: '1', unit: 'un' }), card({ priceCents: 100, qty: '1', unit: 'un' })]);
    expect(r.cards[2].status).toBe('winner');
  });
});

describe('tipos', () => {
  it('RN08 mensagem para tipos incompatíveis', () => {
    expect(checkTypeCompatibility(['peso', 'liquido'])).toBe(TYPE_MISMATCH_MESSAGE);
    expect(TYPE_MISMATCH_MESSAGE).toBe('Compare peso com peso, ou papel higiênico com papel higiênico.');
    expect(checkTypeCompatibility(['peso', 'peso'])).toBeNull();
  });
  it('líquido e unidade rankeiam', () => {
    const l = compare('liquido', [
      card({ priceCents: 500, qty: '500', unit: 'ml' }), // 10/L
      card({ priceCents: 900, qty: '1', unit: 'L' }), // 9/L
    ]);
    expect(l.cards.map((c) => c.status)).toEqual(['worse', 'winner']);
    const u = compare('unidade', [
      card({ priceCents: 1200, qty: '6', unit: 'un' }),
      card({ priceCents: 1500, qty: '10', unit: 'un' }),
    ]);
    expect(u.cards.map((c) => c.status)).toEqual(['worse', 'winner']);
  });
  it('papel: exemplo do PRD, B vence e A fica +83,6%', () => {
    const r = compare('papel', [
      card({ priceCents: 2190, rolls: '12', meters: '30', layers: 1 }),
      card({ priceCents: 1590, rolls: '4', meters: '60', layers: 2 }),
    ]);
    expect(r.cards.map((c) => c.status)).toEqual(['worse', 'winner']);
    expect(formatDiffPct(r.cards[0].diffPct!)).toBe('+83,6%');
  });
  it('papel: por metro A seria vencedor, por camada B vence', () => {
    const r = compare('papel', [
      card({ priceCents: 2190, rolls: '12', meters: '30', layers: 1 }),
      card({ priceCents: 1590, rolls: '4', meters: '60', layers: 2 }),
    ]);
    expect(r.cards[0].cost!.secondary!.value.lt(r.cards[1].cost!.secondary!.value)).toBe(true);
  });
  it('papel: rolos vazio vale 1', () => {
    const r = compare('papel', [
      card({ priceCents: 1000, rolls: '', meters: '100' }),
      card({ priceCents: 1000, rolls: '1', meters: '100' }),
    ]);
    expect(r.cards[1].status).toBe('tie');
  });
});

describe('papel: modo de ranking (camada x metro)', () => {
  const A = () => card({ priceCents: 2190, rolls: '12', meters: '30', layers: 1 });
  const B = () => card({ priceCents: 1590, rolls: '4', meters: '60', layers: 2 });

  it('modo metro: A vence (6,08 vs 6,63) e B fica +8,9% (exato 8,904...%)', () => {
    const r = compare('papel', [A(), B()], { paperMode: 'metro' });
    expect(r.cards.map((c) => c.status)).toEqual(['winner', 'worse']);
    expect(r.cards[0].cost!.primary.suffix).toBe('/100 m');
    expect(formatCostLine(r.cards[0].cost!.primary)).toBe('R$ 6,08/100 m');
    expect(formatCostLine(r.cards[1].cost!.primary)).toBe('R$ 6,63/100 m');
    expect(r.cards[1].diffPct!.toFixed(4)).toBe('8.9041');
    expect(formatDiffPct(r.cards[1].diffPct!)).toBe('+8,9%');
  });
  it('modo metro ignora camadas', () => {
    const r1 = compare('papel', [A(), { ...B(), layers: 1 }], { paperMode: 'metro' });
    const r2 = compare('papel', [A(), { ...B(), layers: 2 }], { paperMode: 'metro' });
    expect(r1.cards[1].diffPct!.eq(r2.cards[1].diffPct!)).toBe(true);
  });
  it('modo metro mostra os dois valores no cartão', () => {
    const c = compare('papel', [A(), B()], { paperMode: 'metro' }).cards[1].cost!;
    expect(formatCostLine(c.secondary!)).toBe('R$ 3,31/100 m de camada');
  });
  it('modo camada (padrão e explícito): B vence, A +83,6%', () => {
    for (const opts of [undefined, { paperMode: 'camada' as const }]) {
      const r = compare('papel', [A(), B()], opts);
      expect(r.cards.map((c) => c.status)).toEqual(['worse', 'winner']);
      expect(formatDiffPct(r.cards[0].diffPct!)).toBe('+83,6%');
    }
  });
  it('modo metro: empate < 1%', () => {
    const r = compare('papel', [
      card({ priceCents: 10000, rolls: '1', meters: '100', layers: 1 }),
      card({ priceCents: 10099, rolls: '1', meters: '100', layers: 1 }),
    ], { paperMode: 'metro' });
    expect(r.cards[1].status).toBe('tie');
  });
});

describe('comprimento: ranking', () => {
  const A = () => card({ priceCents: 1200, qty: '50', unit: 'm' });
  const B = () => card({ priceCents: 750, qty: '25', unit: 'm' });
  it('A 0,24/m vence; B 0,30/m fica +25,0%', () => {
    const r = compare('comprimento', [A(), B()]);
    expect(r.cards.map((c) => c.status)).toEqual(['winner', 'worse']);
    expect(formatDiffPct(r.cards[1].diffPct!)).toBe('+25,0%');
  });
  it('mistura cm e m', () => {
    const r = compare('comprimento', [card({ priceCents: 100, qty: '200', unit: 'cm' }), card({ priceCents: 150, qty: '1', unit: 'm' })]);
    expect(r.cards.map((c) => c.status)).toEqual(['winner', 'worse']);
    expect(formatDiffPct(r.cards[1].diffPct!)).toBe('+200,0%');
  });
  it('empate < 1%', () => {
    const r = compare('comprimento', [card({ priceCents: 10000, qty: '100', unit: 'm' }), card({ priceCents: 10099, qty: '100', unit: 'm' })]);
    expect(r.cards[1].status).toBe('tie');
  });
  it('incompleto fica fora; 1 completo não gera resultado', () => {
    expect(compare('comprimento', [A(), card({ priceCents: 500 })]).ready).toBe(false);
    const r = compare('comprimento', [A(), card({ priceCents: 500 }), B()]);
    expect(r.cards.map((c) => c.position)).toEqual([1, null, 2]);
  });
});

describe('RN03 limites de cartões', () => {
  it('máximo 20', () => {
    expect(canAddCard(19)).toBe(true);
    expect(canAddCard(MAX_CARDS)).toBe(false);
  });
  it('remove qualquer produto quando há mais de 2, nunca abaixo de 2', () => {
    expect(canRemoveCard(0, 2)).toBe(false);
    expect(canRemoveCard(1, 2)).toBe(false);
    expect(canRemoveCard(0, 3)).toBe(true);
    expect(canRemoveCard(1, 3)).toBe(true);
    expect(canRemoveCard(2, 3)).toBe(true);
  });
  it('rotula Produto A..T', () => {
    expect(productLabel(0)).toBe('Produto A');
    expect(productLabel(2)).toBe('Produto C');
    expect(productLabel(19)).toBe('Produto T');
  });
  it('compara 20 cartões', () => {
    const cards = Array.from({ length: 20 }, (_, i) => card({ priceCents: 100 + i * 10, qty: '1', unit: 'kg' }));
    const r = compare('peso', cards);
    expect(r.cards[0].status).toBe('winner');
    expect(r.cards[19].position).toBe(20);
  });
});
