import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_CARDS } from '../core/models';
import { ComparatorStore, parsePersisted } from './comparator.store';

function setup(): ComparatorStore {
  TestBed.resetTestingModule();
  return TestBed.inject(ComparatorStore);
}

describe('ComparatorStore', () => {
  beforeEach(() => localStorage.clear());

  it('começa com 2 cartões vazios e tipo peso', () => {
    const s = setup();
    expect(s.cards().length).toBe(2);
    expect(s.type()).toBe('peso');
    expect(s.result().ready).toBe(false);
  });

  it('adiciona até 20 e esconde o botão no 20º', () => {
    const s = setup();
    for (let i = 0; i < 30; i++) s.add();
    expect(s.cards().length).toBe(MAX_CARDS);
    expect(s.canAdd()).toBe(false);
  });

  it('não remove os 2 primeiros, remove o 3º', () => {
    const s = setup();
    s.add();
    const [a, b, c] = s.cards();
    s.remove(a.id);
    s.remove(b.id);
    expect(s.cards().length).toBe(3);
    s.remove(c.id);
    expect(s.cards().length).toBe(2);
  });

  it('resultado instantâneo ao preencher 2 cartões', () => {
    const s = setup();
    const [a, b] = s.cards();
    s.update(a.id, { priceCents: 1000, qty: '1', unit: 'kg' });
    s.update(b.id, { priceCents: 833, qty: '700', unit: 'g' });
    expect(s.result().ready).toBe(true);
    expect(s.result().cards[0].status).toBe('winner');
    expect(s.result().cards[1].status).toBe('worse');
  });

  it('limpar tudo volta a 2 vazios e desfazer restaura', () => {
    const s = setup();
    s.add();
    s.update(s.cards()[0].id, { priceCents: 500, qty: '2' });
    s.clearAll();
    expect(s.cards().length).toBe(2);
    expect(s.cards()[0].priceCents).toBe(0);
    expect(s.undoVisible()).toBe(true);
    s.undoClear();
    expect(s.cards().length).toBe(3);
    expect(s.cards()[0].priceCents).toBe(500);
    expect(s.undoVisible()).toBe(false);
  });

  it('desfazer some após 5 s', () => {
    vi.useFakeTimers();
    const s = setup();
    s.clearAll();
    vi.advanceTimersByTime(4900);
    expect(s.undoVisible()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(s.undoVisible()).toBe(false);
    vi.useRealTimers();
  });

  it('persiste e restaura tipo, cartões e tema', () => {
    const s = setup();
    s.setType('liquido');
    s.update(s.cards()[0].id, { priceCents: 590, qty: '2', unit: 'L' });
    s.toggleTheme();
    TestBed.tick();
    const s2 = setup();
    expect(s2.type()).toBe('liquido');
    expect(s2.cards()[0].priceCents).toBe(590);
    expect(s2.theme()).toBe('dark');
  });

  it('trocar o tipo mantém preço, zera quantidade e ajusta unidade', () => {
    const s = setup();
    s.update(s.cards()[0].id, { priceCents: 590, qty: '2', unit: 'kg' });
    s.setType('liquido');
    expect(s.cards()[0].priceCents).toBe(590);
    expect(s.cards()[0].qty).toBe('');
    expect(s.cards()[0].unit).toBe('ml');
  });

  it('persiste e restaura o modo de papel', () => {
    const s = setup();
    expect(s.paperMode()).toBe('camada');
    s.setType('papel');
    s.setPaperMode('metro');
    TestBed.tick();
    expect(setup().paperMode()).toBe('metro');
  });

  it('estado antigo sem paperMode e valor inválido caem em camada', () => {
    expect(parsePersisted({ type: 'papel', cards: [] })!.paperMode).toBe('camada');
    expect(parsePersisted({ type: 'papel', cards: [], paperMode: 'xyz' })!.paperMode).toBe('camada');
    expect(parsePersisted({ type: 'papel', cards: [], paperMode: 'metro' })!.paperMode).toBe('metro');
  });

  it('restaura o tipo comprimento do localStorage', () => {
    const s = setup();
    s.setType('comprimento');
    s.update(s.cards()[0].id, { priceCents: 1200, qty: '50', unit: 'm' });
    TestBed.tick();
    const s2 = setup();
    expect(s2.type()).toBe('comprimento');
    expect(s2.cards()[0].unit).toBe('m');
    expect(s2.cards()[0].qty).toBe('50');
  });

  it('estado antigo (peso) continua válido', () => {
    expect(parsePersisted({ type: 'peso', cards: [] })!.type).toBe('peso');
    expect(parsePersisted({ type: 'comprimento', cards: [{ unit: 'cm' }] })!.cards[0].unit).toBe('cm');
    expect(parsePersisted({ type: 'comprimento', cards: [{ unit: 'kg' }] })!.cards[0].unit).toBe('m');
  });

  it('parsePersisted rejeita lixo e completa para 2 cartões', () => {
    expect(parsePersisted(null)).toBeNull();
    expect(parsePersisted({ type: 'x', cards: [] })).toBeNull();
    expect(parsePersisted({ type: 'peso', cards: [] })!.cards.length).toBe(2);
  });
});
