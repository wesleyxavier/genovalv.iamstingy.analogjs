import { InjectionToken } from '@angular/core';
import { IStateRepository } from '../domain/interfaces/istate-repository';
import { FallbackStateRepository } from '../infrastructure/repositories/fallback-state.repository';
import { IndexedDbStateRepository } from '../infrastructure/repositories/indexed-db-state.repository';
import { LocalStorageStateRepository } from '../infrastructure/repositories/local-storage-state.repository';

/** IndexedDB como principal e localStorage como fallback. Troque via `provide` em testes. */
export const STATE_REPOSITORY = new InjectionToken<IStateRepository>('STATE_REPOSITORY', {
  providedIn: 'root',
  factory: () =>
    new FallbackStateRepository(new IndexedDbStateRepository(), new LocalStorageStateRepository()),
});
