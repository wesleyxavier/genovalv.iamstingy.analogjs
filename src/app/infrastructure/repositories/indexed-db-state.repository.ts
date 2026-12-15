import { parsePersisted } from '../../domain/persisted-state';
import { PersistedState } from '../../domain/DTOs/persisted-state.dto';
import { IStateRepository } from '../../domain/interfaces/istate-repository';

export const INDEXED_DB_NAME = 'mao-de-vaca';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const RECORD_KEY = 'v1';

/** Persistência em IndexedDB: armazenamento principal. Rejeita quando o IndexedDB não existe. */
export class IndexedDbStateRepository implements IStateRepository {
  private db: Promise<IDBDatabase> | null = null;

  constructor(private readonly dbName: string = INDEXED_DB_NAME) {}

  async load(): Promise<PersistedState | null> {
    const value = await this.request('readonly', (store) => store.get(RECORD_KEY));
    return parsePersisted(value);
  }

  async save(state: PersistedState): Promise<void> {
    await this.request('readwrite', (store) => store.put(state, RECORD_KEY));
  }

  private open(): Promise<IDBDatabase> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB indisponível'));
    }
    this.db ??= new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(this.dbName, DB_VERSION);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Falha ao abrir o IndexedDB'));
      req.onblocked = () => reject(new Error('IndexedDB bloqueado'));
    }).catch((error: unknown) => {
      this.db = null;
      throw error;
    });
    return this.db;
  }

  private async request<T>(
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, mode);
      const req = run(tx.objectStore(STORE_NAME));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error ?? new Error('Falha na transação do IndexedDB'));
      tx.onabort = () => reject(tx.error ?? new Error('Transação do IndexedDB abortada'));
    });
  }
}
