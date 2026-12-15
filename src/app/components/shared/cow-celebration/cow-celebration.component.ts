import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MoneyBillComponent } from '../money-bill/money-bill.component';

@Component({
  selector: 'app-cow-celebration',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MoneyBillComponent],
  templateUrl: './cow-celebration.component.html',
  styles: ':host { display: contents; }',
})
export class CowCelebrationComponent {}
