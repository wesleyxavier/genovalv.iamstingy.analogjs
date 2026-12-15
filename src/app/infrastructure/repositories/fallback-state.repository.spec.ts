import { describe, expect, it, vi } from 'vitest';
import { PersistedState } from '../../domain/DTOs/persisted-state.dto';
import { IStateRepository } from '../../domain/interfaces/istate-repository';
import { createCard } from '../../domain/card-factory';
import { FallbackStateRepository } from './fallback-state.repository';

const STATE: PersistedState = {
  type: 'peso',
  cards: [createCard(1, 'g'), createCard(2, 'g')],
  paperMode: 'camada',
};

function memory(initial: PersistedState | null = null): IStateRepository & { saved: PersistedState | null } {
  const repo = {
    saved: initial,
    load: vi.fn(async () => repo.saved),
    save: vi.fn(async (s: PersistedState) => {
      repo.saved = s;
    }),
  };
  return repo;
}

function broken(): IStateRepository {
  return {
    load: vi.fn(async () => {
      throw new Error('indisponível');
    }),
    save: vi.fn(async () => {
      throw new Error('indisponível');
    }),
  };
}

describe('FallbackStateRepository', () => {
  it('lê do principal quando ele tem estado', async () => {
    const primary = memory(STATE);
    const fallback = memory(null);
    const repo = new FallbackStateRepository(primary, fallback);
    expect(await repo.load()).toEqual(STATE);
    expect(fallback.load).not.toHaveBeenCalled();
  });

  it('migra o estado do fallback para o principal vazio', async () => {
    const primary = memory(null);
    const fallback = memory(STATE);
    const repo = new FallbackStateRepository(primary, fallback);
    expect(await repo.load()).toEqual(STATE);
    expect(primary.saved).toEqual(STATE);
  });

  it('lê do fallback quando o principal falha, sem tentar migrar', async () => {
    const primary = broken();
    const fallback = memory(STATE);
    const repo = new FallbackStateRepository(primary, fallback);
    expect(await repo.load()).toEqual(STATE);
    expect(primary.save).not.toHaveBeenCalled();
  });

  it('devolve null quando nenhum tem estado, mesmo com o fallback indisponível', async () => {
    const repo = new FallbackStateRepository(broken(), broken());
    expect(await repo.load()).toBeNull();
  });

  it('grava no principal e deixa o fallback intocado', async () => {
    const primary = memory();
    const fallback = memory();
    await new FallbackStateRepository(primary, fallback).save(STATE);
    expect(primary.saved).toEqual(STATE);
    expect(fallback.save).not.toHaveBeenCalled();
  });

  it('grava no fallback quando o principal falha', async () => {
    const fallback = memory();
    await new FallbackStateRepository(broken(), fallback).save(STATE);
    expect(fallback.saved).toEqual(STATE);
  });
});
