import { describe, expect, it } from 'vitest';
import { createCard } from '../../domain/card-factory';
import { IndexedDbStateRepository } from './indexed-db-state.repository';

describe('IndexedDbStateRepository', () => {
  // O jsdom não tem IndexedDB: o fallback depende dessa rejeição.
  it('rejeita load e save quando o IndexedDB não existe', async () => {
    expect(typeof indexedDB).toBe('undefined');
    const repo = new IndexedDbStateRepository();
    await expect(repo.load()).rejects.toThrow('IndexedDB indisponível');
    await expect(
      repo.save({ type: 'peso', cards: [createCard(1, 'g'), createCard(2, 'g')], paperMode: 'camada' }),
    ).rejects.toThrow('IndexedDB indisponível');
  });
});
