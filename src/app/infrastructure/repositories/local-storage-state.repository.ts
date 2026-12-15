import { parsePersisted } from '../../domain/persisted-state';
import { PersistedState } from '../../domain/DTOs/persisted-state.dto';
import { IStateRepository } from '../../domain/interfaces/istate-repository';

export const LOCAL_STORAGE_KEY = 'mao-de-vaca:v1';

/** Persistência em `localStorage`: fallback do IndexedDB e origem da migração do estado antigo. */
export class LocalStorageStateRepository implements IStateRepository {
  constructor(private readonly key: string = LOCAL_STORAGE_KEY) {}

  async load(): Promise<PersistedState | null> {
    const raw = localStorage.getItem(this.key);
    if (!raw) return null;
    try {
      return parsePersisted(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  async save(state: PersistedState): Promise<void> {
    localStorage.setItem(this.key, JSON.stringify(state));
  }
}
