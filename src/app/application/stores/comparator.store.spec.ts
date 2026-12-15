import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_CARDS } from '../../domain/models';
import { CALC_SPIN_MS, ComparatorStore, UNDO_MS, parsePersisted } from './comparator.store';

function setup(): ComparatorStore {
  TestBed.resetTestingModule();
  return TestBed.inject(ComparatorStore);
}

/** Deixa o salvamento assíncrono (IndexedDB indisponível no jsdom -> localStorage) terminar. */
const flushSaves = () => new Promise<void>((resolve) => setTimeout(resolve));

describe('ComparatorStore', () => {
  beforeEach(() => localStorage.clear());

  it('não sobrescreve o estado salvo antes de carregar', async () => {
    const s = setup();
    await s.hydrate();
    s.update(s.cards()[0].id, { priceCents: 777, qty: '3', unit: 'kg' });
    TestBed.tick();
    await flushSaves();

    const s2 = setup();
    expect(s2.ready()).toBe(false);
    TestBed.tick();
    await flushSaves();
    await s2.hydrate();
    expect(s2.ready()).toBe(true);
    expect(s2.cards()[0].priceCents).toBe(777);
  });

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

  it('remove qualquer cartão quando há mais de 2 e oferece desfazer por 3 s', () => {
    vi.useFakeTimers();
    const s = setup();
    s.add();
    const [a, b, c] = s.cards();
    s.remove(a.id);
    expect(s.cards().map((x) => x.id)).toEqual([b.id, c.id]);
    expect(s.undoVisible()).toBe(true);
    expect(s.toastUndo()).toBe(true);
    s.undoClear();
    expect(s.cards().length).toBe(3);
    expect(s.undoVisible()).toBe(false);

    // Não remove abaixo de 2
    s.remove(b.id);
    s.remove(a.id);
    expect(s.cards().length).toBe(2);
    vi.advanceTimersByTime(UNDO_MS);
    expect(s.undoVisible()).toBe(false);
    vi.useRealTimers();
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

  it('desfazer some após 3 s', () => {
    vi.useFakeTimers();
    const s = setup();
    s.clearAll();
    vi.advanceTimersByTime(2900);
    expect(s.undoVisible()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(s.undoVisible()).toBe(false);
    vi.useRealTimers();
  });

  it('persiste e restaura tipo e cartões', async () => {
    const s = setup();
    await s.hydrate();
    s.setType('liquido');
    s.update(s.cards()[0].id, { priceCents: 590, qty: '2', unit: 'L' });
    TestBed.tick();
    await flushSaves();
    const s2 = setup();
    await s2.hydrate();
    expect(s2.type()).toBe('liquido');
    expect(s2.cards()[0].priceCents).toBe(590);
  });

  it('trocar o tipo mantém preço, zera quantidade e ajusta unidade', () => {
    const s = setup();
    s.update(s.cards()[0].id, { priceCents: 590, qty: '2', unit: 'kg' });
    s.setType('liquido');
    expect(s.cards()[0].priceCents).toBe(590);
    expect(s.cards()[0].qty).toBe('');
    expect(s.cards()[0].unit).toBe('ml');
  });

  it('tryCalc abre skipAsk quando há produto incompleto com >= 2 completos e okSkip calcula', () => {
    vi.useFakeTimers();
    const s = setup();
    s.add();
    const [a, b] = s.cards();
    s.update(a.id, { priceCents: 1000, qty: '1', unit: 'kg' });
    s.update(b.id, { priceCents: 800, qty: '1', unit: 'kg' });
    s.tryCalc();
    expect(s.skipAsk()).toBe(true);
    s.okSkip();
    expect(s.skipAsk()).toBe(false);
    expect(s.cards().length).toBe(2);
    expect(s.calc()).toBe(true);
    vi.advanceTimersByTime(CALC_SPIN_MS);
    expect(s.calc()).toBe(false);
    expect(s.revealed()).toBe(true);
    expect(s.celebrate()).toBe(true);
    vi.useRealTimers();
  });

  it('persiste e restaura o modo de papel', async () => {
    const s = setup();
    await s.hydrate();
    expect(s.paperMode()).toBe('camada');
    s.setType('papel');
    s.setPaperMode('metro');
    TestBed.tick();
    await flushSaves();
    const s2 = setup();
    await s2.hydrate();
    expect(s2.paperMode()).toBe('metro');
  });

  it('estado antigo sem paperMode e valor inválido caem em camada', () => {
    expect(parsePersisted({ type: 'papel', cards: [] })!.paperMode).toBe('camada');
    expect(parsePersisted({ type: 'papel', cards: [], paperMode: 'xyz' })!.paperMode).toBe('camada');
    expect(parsePersisted({ type: 'papel', cards: [], paperMode: 'metro' })!.paperMode).toBe('metro');
  });

  it('restaura o tipo comprimento do localStorage', async () => {
    const s = setup();
    await s.hydrate();
    s.setType('comprimento');
    s.update(s.cards()[0].id, { priceCents: 1200, qty: '50', unit: 'm' });
    TestBed.tick();
    await flushSaves();
    const s2 = setup();
    await s2.hydrate();
    expect(s2.type()).toBe('comprimento');
    expect(s2.cards()[0].unit).toBe('m');
    expect(s2.cards()[0].qty).toBe('50');
  });

  it('parsePersisted rejeita lixo e completa para 2 cartões', () => {
    expect(parsePersisted(null)).toBeNull();
    expect(parsePersisted({ type: 'x', cards: [] })).toBeNull();
    const parsed = parsePersisted({ type: 'peso', cards: [] })!;
    expect(parsed.cards.length).toBe(2);
  });
});
