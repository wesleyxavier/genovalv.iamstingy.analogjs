import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { sanitizeDecimalInput, sanitizeIntegerInput } from '../../../domain/decimal';
import { formatCostLine, formatDiffPct } from '../../../domain/format';
import { CardResult, ComparisonType, CostRule, Layers, PaperMode, ProductInput } from '../../../domain/models';
import { formatCentsField, priceCentsFromInput } from '../../../domain/money';
import { CloseIconComponent } from '../close-icon/close-icon.component';
import { CrownIconComponent } from '../crown-icon/crown-icon.component';

@Component({
  selector: 'app-product-card',
  imports: [CloseIconComponent, CrownIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-card.component.html',
})
export class ProductCardComponent {
  readonly card = input.required<ProductInput>();
  readonly label = input.required<string>();
  readonly result = input.required<CardResult>();
  readonly ready = input.required<boolean>();
  readonly type = input.required<ComparisonType>();
  readonly rule = input.required<CostRule>();
  readonly removable = input.required<boolean>();
  readonly paperMode = input<PaperMode>('camada');

  readonly patch = output<Partial<ProductInput>>();
  readonly remove = output<void>();

  protected readonly priceText = computed(() => formatCentsField(this.card().priceCents));
  protected readonly isPaper = computed(() => this.type() === 'papel');
  protected readonly statusClass = computed(() => {
    const s = this.result().status;
    return this.ready() && (s === 'winner' || s === 'tie') ? 'card--win' : '';
  });
  protected readonly primary = computed(() => {
    const c = this.result().cost;
    return c ? formatCostLine(c.primary) : '';
  });
  protected readonly secondary = computed(() => {
    const c = this.result().cost?.secondary;
    return c ? formatCostLine(c) : '';
  });
  protected readonly diff = computed(() => {
    const d = this.result().diffPct;
    return d ? formatDiffPct(d) : '';
  });

  protected onPrice(ev: Event): void {
    const el = ev.target as HTMLInputElement;
    const cents = priceCentsFromInput(el.value);
    el.value = formatCentsField(cents); // mantém máscara sincronizada
    this.patch.emit({ priceCents: cents });
  }

  protected onDecimal(ev: Event, field: 'qty' | 'meters'): void {
    const el = ev.target as HTMLInputElement;
    el.value = sanitizeDecimalInput(el.value);
    this.patch.emit({ [field]: el.value });
  }

  protected onRolls(ev: Event): void {
    const el = ev.target as HTMLInputElement;
    el.value = sanitizeIntegerInput(el.value);
    this.patch.emit({ rolls: el.value });
  }

  protected setUnit(unit: string): void {
    this.patch.emit({ unit });
  }

  protected setLayers(layers: Layers): void {
    this.patch.emit({ layers });
  }
}
