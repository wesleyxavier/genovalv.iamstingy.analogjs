import { PersistedState } from '../../domain/DTOs/persisted-state.dto';
import { IStateRepository } from '../../domain/interfaces/istate-repository';

/**
 * Usa `primary` sempre que ele responde; cai em `fallback` quando o `primary` falha.
 * Se o `primary` está vazio e o `fallback` tem estado, migra o estado para o `primary`.
 */
export class FallbackStateRepository implements IStateRepository {
  constructor(
    private readonly primary: IStateRepository,
    private readonly fallback: IStateRepository,
  ) {}

  async load(): Promise<PersistedState | null> {
    let primaryAvailable = true;
    try {
      const state = await this.primary.load();
      if (state) return state;
    } catch {
      primaryAvailable = false;
    }

    const legacy = await this.safeLoadFallback();
    if (legacy && primaryAvailable) {
      await this.primary.save(legacy).catch(() => undefined);
    }
    return legacy;
  }

  async save(state: PersistedState): Promise<void> {
    try {
      await this.primary.save(state);
    } catch {
      await this.fallback.save(state);
    }
  }

  private async safeLoadFallback(): Promise<PersistedState | null> {
    try {
      return await this.fallback.load();
    } catch {
      return null;
    }
  }
}
