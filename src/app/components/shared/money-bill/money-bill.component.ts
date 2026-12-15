import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'g[app-money-bill]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './money-bill.component.html',
})
export class MoneyBillComponent {}
