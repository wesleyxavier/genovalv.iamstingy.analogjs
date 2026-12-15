import { PersistedState } from '../DTOs/persisted-state.dto';

/**
 * Porta de persistência do estado. As implementações ficam em `infrastructure/repositories/`.
 * `load` devolve `null` quando não há estado salvo (ou ele é inválido) e rejeita quando o
 * armazenamento está indisponível.
 */
export interface IStateRepository {
  load(): Promise<PersistedState | null>;
  save(state: PersistedState): Promise<void>;
}
