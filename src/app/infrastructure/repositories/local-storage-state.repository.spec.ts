import { beforeEach, describe, expect, it } from 'vitest';
import { createCard } from '../../domain/card-factory';
import { LOCAL_STORAGE_KEY, LocalStorageStateRepository } from './local-storage-state.repository';

describe('LocalStorageStateRepository', () => {
  beforeEach(() => localStorage.clear());

  it('devolve null quando não há nada salvo', async () => {
    expect(await new LocalStorageStateRepository().load()).toBeNull();
  });

  it('salva e restaura o estado', async () => {
    const repo = new LocalStorageStateRepository();
    const cards = [{ ...createCard(1, 'kg'), priceCents: 590, qty: '2' }, createCard(2, 'kg')];
    await repo.save({ type: 'peso', cards, paperMode: 'metro' });
    const loaded = await repo.load();
    expect(loaded?.paperMode).toBe('metro');
    expect(loaded?.cards[0].priceCents).toBe(590);
  });

  it('lê o formato antigo na chave original', async () => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ type: 'liquido', cards: [] }));
    const loaded = await new LocalStorageStateRepository().load();
    expect(loaded?.type).toBe('liquido');
    expect(loaded?.cards.length).toBe(2);
  });

  it('trata JSON inválido como estado ausente', async () => {
    localStorage.setItem(LOCAL_STORAGE_KEY, '{quebrado');
    expect(await new LocalStorageStateRepository().load()).toBeNull();
  });
});
