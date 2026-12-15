import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { CALC_SPIN_MS, ComparatorStore } from './application/stores/comparator.store';

describe('App', () => {
  it('renderiza layout v4 com 2 produtos, visor, botão Comparar, cupom e 5 abas', async () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.mdv-header svg')).not.toBeNull();
    expect(el.querySelector('.mdv-bubble')).not.toBeNull();
    expect(el.querySelector('[aria-label="Escolher tema de cores"]')).toBeNull();
    expect(el.querySelectorAll('.mdv-card').length).toBe(2);
    expect(el.textContent).toContain('Produto A');
    expect(el.textContent).toContain('Produto B');
    expect(el.querySelector('#mdv-price')).not.toBeNull();
    expect(el.querySelector('#mdv-qty')).not.toBeNull();
    expect(el.textContent).toContain('Comparar');
    expect(el.textContent).toContain('CUPOM MÃO DE VACA');
    expect(el.querySelectorAll('[role="tab"]').length).toBe(5);
    expect(el.querySelector('[aria-label="Adicionar produto"]')).not.toBeNull();
    expect(el.querySelector('[aria-label="Limpar tudo"]')).not.toBeNull();
  });

  it('mostra o loading enquanto o estado salvo carrega e some depois', async () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[aria-label="Carregando"]')).not.toBeNull();

    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('[aria-label="Carregando"]')).toBeNull();
  });

  it('executa fluxo de Comparar com roleta e celebração', async () => {
    vi.useFakeTimers();
    localStorage.clear();
    const fixture = TestBed.createComponent(App);
    const store = TestBed.inject(ComparatorStore);
    const [a, b] = store.cards();
    store.update(a.id, { priceCents: 1690, qty: '1', unit: 'kg' });
    store.update(b.id, { priceCents: 1790, qty: '1', unit: 'kg' });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const compareBtn = el.querySelector('.mdv-compare-btn') as HTMLButtonElement;
    compareBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('[aria-label="Calculando"]')).not.toBeNull();

    vi.advanceTimersByTime(CALC_SPIN_MS);
    fixture.detectChanges();

    const cel = el.querySelector('[aria-label="Resultado da comparação"]');
    expect(cel).not.toBeNull();
    expect(cel!.textContent).toContain('Melhor economia: Produto A');
    vi.useRealTimers();
  });
});
