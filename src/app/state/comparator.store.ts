import { Injectable, computed, effect, signal } from '@angular/core';
import { canAddCard, canRemoveCard, compare } from '../core/compare';
import {
  ComparisonType,
  DEFAULT_PAPER_MODE,
  Layers,
  MAX_CARDS,
  MIN_CARDS,
  PaperMode,
  ProductInput,
} from '../core/models';
import { RULES, TYPE_ORDER } from '../core/rules';

export type Theme = 'light' | 'dark';

interface PersistedState {
  type: ComparisonType;
  cards: ProductInput[];
  theme: Theme;
  paperMode: PaperMode;
}

interface Snapshot {
  type: ComparisonType;
  cards: ProductInput[];
}

const STORAGE_KEY = 'mao-de-vaca:v1';
const UNDO_MS = 5000;

@Injectable({ providedIn: 'root' })
export class ComparatorStore {
  private nextId = 1;
  private undoTimer: ReturnType<typeof setTimeout> | null = null;

  readonly type = signal<ComparisonType>('peso');
  readonly cards = signal<ProductInput[]>([]);
  readonly theme = signal<Theme>('light');
  readonly paperMode = signal<PaperMode>(DEFAULT_PAPER_MODE);
  readonly undoVisible = signal(false);
  /** id do cartão recém-adicionado, para foco no preço. */
  readonly focusId = signal<number | null>(null);
  private snapshot: Snapshot | null = null;

  readonly result = computed(() => compare(this.type(), this.cards(), { paperMode: this.paperMode() }),
  );
  readonly canAdd = computed(() => canAddCard(this.cards().length));
  readonly rule = computed(() => RULES[this.type()]);

  constructor() {
    const saved = this.load();
    if (saved) {
      this.type.set(saved.type);
      this.cards.set(saved.cards);
      this.theme.set(saved.theme);
      this.paperMode.set(saved.paperMode);
    } else {
      this.cards.set(this.emptyCards());
      this.theme.set(this.preferredTheme());
    }
    this.nextId = this.cards().reduce((m, c) => Math.max(m, c.id), 0) + 1;

    effect(() => {
      document.documentElement.dataset['theme'] = this.theme();
    });
    effect(() => {
      this.save({ type: this.type(), cards: this.cards(),
        theme: this.theme(),
        paperMode: this.paperMode(),
      });
    });
  }

  setType(type: ComparisonType): void {
    if (type === this.type()) return;
    const rule = RULES[type];
    // Troca de tipo: mantém preço, zera quantidades (unidades mudam de significado).
    this.cards.update((cs) =>
      cs.map((c) => ({
        ...c,
        qty: '',
        unit: rule.defaultUnit,
        rolls: '',
        meters: '',
        layers: 1 as Layers,
      })),
    );
    this.type.set(type);
  }

  update(id: number, patch: Partial<ProductInput>): void {
    this.cards.update((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  add(): void {
    if (!this.canAdd()) return;
    const card = this.emptyCard();
    this.cards.update((cs) => [...cs, card]);
    this.focusId.set(card.id);
  }

  remove(id: number): void {
    const cs = this.cards();
    const index = cs.findIndex((c) => c.id === id);
    if (index === -1 || !canRemoveCard(index, cs.length)) return;
    this.cards.set(cs.filter((c) => c.id !== id));
  }

  clearAll(): void {
    this.snapshot = { type: this.type(), cards: this.cards() };
    this.cards.set(this.emptyCards());
    this.undoVisible.set(true);
    if (this.undoTimer) clearTimeout(this.undoTimer);
    this.undoTimer = setTimeout(() => this.dismissUndo(), UNDO_MS);
  }

  undoClear(): void {
    if (!this.snapshot) return;
    this.type.set(this.snapshot.type);
    this.cards.set(this.snapshot.cards);
    this.dismissUndo();
  }

  dismissUndo(): void {
    if (this.undoTimer) clearTimeout(this.undoTimer);
    this.undoTimer = null;
    this.snapshot = null;
    this.undoVisible.set(false);
  }

  setPaperMode(mode: PaperMode): void {
    this.paperMode.set(mode);
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  private emptyCard(): ProductInput {
    return {
      id: this.nextId++,
      priceCents: 0,
      qty: '',
      unit: RULES[this.type()].defaultUnit,
      rolls: '',
      meters: '',
      layers: 1,
    };
  }

  private emptyCards(): ProductInput[] {
    return Array.from({ length: MIN_CARDS }, () => this.emptyCard());
  }

  private preferredTheme(): Theme {
    try {
      return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  private save(state: PersistedState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage indisponível: segue sem persistir */
    }
  }

  private load(): PersistedState | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return parsePersisted(JSON.parse(raw));
    } catch {
      return null;
    }
  }
}

/** Valida/sanitiza o JSON salvo; retorna null se inválido. Exportado para teste. */
export function parsePersisted(data: unknown): PersistedState | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  const type = d['type'] as ComparisonType;
  if (!TYPE_ORDER.includes(type)) return null;
  if (!Array.isArray(d['cards'])) return null;
  const rule = RULES[type];
  const cards: ProductInput[] = (d['cards'] as Record<string, unknown>[])
    .slice(0, MAX_CARDS)
    .map((c, i) => ({
      id: typeof c?.['id'] === 'number' ? (c['id'] as number) : i + 1,
      priceCents:
        typeof c?.['priceCents'] === 'number' && c['priceCents'] >= 0
          ? Math.floor(c['priceCents'] as number)
          : 0,
      qty: typeof c?.['qty'] === 'string' ? (c['qty'] as string) : '',
      unit:
        typeof c?.['unit'] === 'string' &&
        (rule.units.some((u) => u.value === c['unit']) || type === 'papel')
          ? (c['unit'] as string)
          : rule.defaultUnit,
      rolls: typeof c?.['rolls'] === 'string' ? (c['rolls'] as string) : '',
      meters: typeof c?.['meters'] === 'string' ? (c['meters'] as string) : '',
      layers: c?.['layers'] === 2 ? 2 : 1,
    }));
  while (cards.length < MIN_CARDS) {
    cards.push({
      id: Math.max(0, ...cards.map((c) => c.id)) + 1,
      priceCents: 0,
      qty: '',
      unit: rule.defaultUnit,
      rolls: '',
      meters: '',
      layers: 1,
    });
  }
  const theme: Theme = d['theme'] === 'dark' ? 'dark' : 'light';
  // Estado antigo (sem o campo) ou inválido cai em 'camada'.
  const paperMode: PaperMode = d['paperMode'] === 'metro' ? 'metro' : DEFAULT_PAPER_MODE;
  return { type, cards, theme, paperMode };
}
