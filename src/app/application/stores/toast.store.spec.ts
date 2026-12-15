import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastStore, UNDO_MS } from './toast.store';

describe('ToastStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup(): ToastStore {
    TestBed.resetTestingModule();
    return TestBed.inject(ToastStore);
  }

  it('mostra o aviso e some após UNDO_MS, chamando onDismiss', () => {
    const toast = setup();
    let dismissed = 0;
    toast.show('Tudo limpo', true, () => dismissed++);
    expect(toast.visible()).toBe(true);
    expect(toast.message()).toBe('Tudo limpo');
    expect(toast.undo()).toBe(true);

    vi.advanceTimersByTime(UNDO_MS - 1);
    expect(toast.visible()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(toast.visible()).toBe(false);
    expect(toast.message()).toBe('');
    expect(dismissed).toBe(1);
  });

  it('dismiss manual limpa o estado e roda onDismiss uma vez', () => {
    const toast = setup();
    let dismissed = 0;
    toast.show('x', false, () => dismissed++);
    toast.dismiss();
    toast.dismiss();
    expect(toast.visible()).toBe(false);
    expect(dismissed).toBe(1);
  });

  it('um novo aviso reinicia o tempo e não roda o onDismiss do anterior', () => {
    const toast = setup();
    let first = 0;
    toast.show('a', true, () => first++);
    vi.advanceTimersByTime(UNDO_MS - 100);
    toast.show('b', false);
    vi.advanceTimersByTime(200);
    expect(toast.visible()).toBe(true);
    expect(toast.message()).toBe('b');
    expect(first).toBe(0);
  });
});
