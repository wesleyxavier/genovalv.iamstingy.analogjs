import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { App } from './app';

describe('App', () => {
  it('renderiza 2 cartões, selo vazio e botão de adicionar', async () => {
    localStorage.clear();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('app-product-card').length).toBe(2);
    expect(el.textContent).toContain('Produto A');
    expect(el.textContent).toContain('Produto B');
    expect(el.textContent).toContain('Adicionar produto');
    expect(el.textContent).toContain('Limpar Tudo');
  });
});
