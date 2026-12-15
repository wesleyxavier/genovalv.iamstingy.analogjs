import { Injectable, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { STATE_REPOSITORY } from '../../di/injection-tokens.constants';
import { canAddCard, canRemoveCard, compare } from '../../domain/compare';
import { createCard } from '../../domain/card-factory';
import { productLabel } from '../../domain/format';
import {
  ComparisonType,
  DEFAULT_PAPER_MODE,
  Layers,
  MIN_CARDS,
  PaperMode,
  ProductInput,
} from '../../domain/models';
import { RULES } from '../../domain/rules';
import { ToastStore } from './toast.store';

export { parsePersisted } from '../../domain/persisted-state';
export { UNDO_MS } from './toast.store';

export type ActiveField = 'price' | 'qty' | 'rolls';

interface Snapshot {
  type: ComparisonType;
  cards: ProductInput[];
  activeId: number;
}

export const CALC_SPIN_MS = 1500;

@Injectable({ providedIn: 'root' })
export class ComparatorStore implements OnDestroy {
  private readonly repository = inject(STATE_REPOSITORY);
  private readonly toast = inject(ToastStore);

  private nextId = 1;
  private calcTimer: ReturnType<typeof setTimeout> | null = null;
  private hydration: Promise<void> | null = null;

  readonly type = signal<ComparisonType>('peso');
  readonly cards = signal<ProductInput[]>([]);
  readonly paperMode = signal<PaperMode>(DEFAULT_PAPER_MODE);
  readonly activeId = signal<number>(1);
  readonly field = signal<ActiveField>('price');

  readonly revealed = signal(false);
  readonly calc = signal(false);
  readonly celebrate = signal(false);
  readonly skipAsk = signal(false);
  readonly confirmClear = signal(false);

  readonly undoVisible = this.toast.visible;
  readonly toastMessage = this.toast.message;
  readonly toastUndo = this.toast.undo;
  /** id do cartão recém-adicionado, para foco no preço. */
  readonly focusId = signal<number | null>(null);
  private snapshot: Snapshot | null = null;

  /** `true` depois que o estado salvo foi carregado (ou que não havia nenhum). */
  private readonly readyState = signal(false);
  readonly ready = this.readyState.asReadonly();

  readonly result = computed(() =>
    compare(this.type(), this.cards(), { paperMode: this.paperMode() }),
  );
  readonly canAdd = computed(() => canAddCard(this.cards().length));
  readonly rule = computed(() => RULES[this.type()]);

  constructor() {
    this.cards.set(this.emptyCards());
    this.syncIdsWithCards();

    effect(() => {
      const state = {
        type: this.type(),
        cards: this.cards(),
        paperMode: this.paperMode(),
      };
      // Antes de carregar, salvar sobrescreveria o estado guardado com os cartões vazios.
      if (!this.ready()) return;
      this.repository.save(state).catch(() => {
        /* armazenamento indisponível: segue sem persistir */
      });
    });
  }

  ngOnDestroy(): void {
    if (this.calcTimer) clearTimeout(this.calcTimer);
  }

  /** Carrega o estado salvo. Seguro chamar mais de uma vez. */
  hydrate(): Promise<void> {
    this.hydration ??= this.loadSaved();
    return this.hydration;
  }

  private async loadSaved(): Promise<void> {
    const saved = await this.repository.load().catch(() => null);
    if (saved) {
      this.type.set(saved.type);
      this.cards.set(saved.cards);
      this.paperMode.set(saved.paperMode);
      this.syncIdsWithCards();
    }
    this.readyState.set(true);
  }

  private syncIdsWithCards(): void {
    this.nextId = this.cards().reduce((m, c) => Math.max(m, c.id), 0) + 1;
    this.activeId.set(this.cards()[0]?.id ?? 1);
  }

  setType(type: ComparisonType): void {
    if (type === this.type()) return;
    const rule = RULES[type];
    if (this.calcTimer) clearTimeout(this.calcTimer);
    this.revealed.set(false);
    this.calc.set(false);
    this.celebrate.set(false);
    this.field.set('price');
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

  selectCard(id: number): void {
    if (!this.cards().some((c) => c.id === id)) return;
    this.activeId.set(id);
    this.field.set('price');
  }

  cycleActive(delta: number): void {
    const cs = this.cards();
    if (cs.length < 2) return;
    const idx = Math.max(
      0,
      cs.findIndex((c) => c.id === this.activeId()),
    );
    const nextIdx = (idx + delta + cs.length) % cs.length;
    this.activeId.set(cs[nextIdx].id);
    this.field.set('price');
  }

  setField(field: ActiveField): void {
    this.field.set(field);
  }

  update(id: number, patch: Partial<ProductInput>): void {
    this.revealed.set(false);
    this.cards.update((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  add(): void {
    if (!this.canAdd()) return;
    this.revealed.set(false);
    const card = this.emptyCard();
    this.cards.update((cs) => [...cs, card]);
    this.activeId.set(card.id);
    this.field.set('price');
    this.focusId.set(card.id);
  }

  remove(id: number): void {
    const cs = this.cards();
    const index = cs.findIndex((c) => c.id === id);
    if (index === -1 || !canRemoveCard(index, cs.length)) return;
    const rest = cs.filter((c) => c.id !== id);
    this.snapshot = { type: this.type(), cards: cs, activeId: this.activeId() };
    this.revealed.set(false);
    this.cards.set(rest);
    if (this.activeId() === id) {
      this.activeId.set(rest[0].id);
      this.field.set('price');
    }
    this.flash(`${productLabel(index)} removido`, true);
  }

  askClear(): void {
    this.confirmClear.set(true);
  }

  cancelClear(): void {
    this.confirmClear.set(false);
  }

  okClear(): void {
    this.confirmClear.set(false);
    this.clearAll();
  }

  clearAll(): void {
    this.snapshot = { type: this.type(), cards: this.cards(), activeId: this.activeId() };
    const fresh = this.emptyCards();
    this.revealed.set(false);
    this.celebrate.set(false);
    this.calc.set(false);
    this.cards.set(fresh);
    this.activeId.set(fresh[0].id);
    this.field.set('price');
    this.flash('Tudo limpo', true);
  }

  undoClear(): void {
    if (!this.snapshot) return;
    this.type.set(this.snapshot.type);
    this.cards.set(this.snapshot.cards);
    this.activeId.set(this.snapshot.activeId);
    this.revealed.set(false);
    this.dismissUndo();
  }

  dismissUndo(): void {
    this.snapshot = null;
    this.toast.dismiss();
  }

  tryCalc(): void {
    const rule = this.rule();
    const cs = this.cards();
    const incomplete = cs.filter((c) => !rule.isComplete(c));
    const completeCount = cs.length - incomplete.length;
    if (completeCount < MIN_CARDS) {
      this.flash('Preencha preço e quantidade de pelo menos 2 produtos', false);
      return;
    }
    if (incomplete.length > 0) {
      this.skipAsk.set(true);
      return;
    }
    this.spin();
  }

  cancelSkip(): void {
    this.skipAsk.set(false);
  }

  okSkip(): void {
    const rule = this.rule();
    const keep = this.cards().filter((c) => rule.isComplete(c));
    this.skipAsk.set(false);
    if (keep.length < MIN_CARDS) return;
    this.cards.set(keep);
    if (!keep.some((c) => c.id === this.activeId())) {
      this.activeId.set(keep[0].id);
    }
    this.spin();
  }

  spin(): void {
    if (this.calcTimer) clearTimeout(this.calcTimer);
    this.calc.set(true);
    this.revealed.set(false);
    this.celebrate.set(false);
    this.calcTimer = setTimeout(() => {
      const ready = this.result().ready;
      this.calc.set(false);
      this.revealed.set(ready);
      this.celebrate.set(ready);
    }, CALC_SPIN_MS);
  }

  closeCelebrate(): void {
    const winner = this.result().cards.find((c) => c.status === 'winner');
    this.celebrate.set(false);
    if (winner) {
      this.activeId.set(winner.id);
    }
    this.field.set('price');
  }

  setPaperMode(mode: PaperMode): void {
    this.paperMode.set(mode);
  }

  private flash(message: string, undo: boolean): void {
    if (!undo) this.snapshot = null;
    this.toast.show(message, undo, () => {
      this.snapshot = null;
    });
  }

  private emptyCard(): ProductInput {
    return createCard(this.nextId++, RULES[this.type()].defaultUnit);
  }

  private emptyCards(): ProductInput[] {
    return Array.from({ length: MIN_CARDS }, () => this.emptyCard());
  }
}
