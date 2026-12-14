import { ChangeDetectionStrategy, Component, afterRenderEffect, inject } from '@angular/core';
import { canRemoveCard } from './core/compare';
import { productLabel } from './core/format';
import { MAX_CARDS } from './core/models';
import { TYPE_ORDER, RULES } from './core/rules';
import { ComparatorStore } from './state/comparator.store';
import { ProductCard } from './ui/product-card';

@Component({
  selector: 'app-root',
  imports: [ProductCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(ComparatorStore);
  protected readonly types = TYPE_ORDER.map((t) => ({ value: t, label: RULES[t].label }));
  protected readonly maxCards = MAX_CARDS;
  protected readonly label = productLabel;
  protected readonly canRemove = canRemoveCard;

  constructor() {
    // Novo cartão entra no fim já com foco no preço.
    afterRenderEffect(() => {
      const id = this.store.focusId();
      if (id === null) return;
      document.getElementById(`price-${id}`)?.focus();
      this.store.focusId.set(null);
    });
  }
}
