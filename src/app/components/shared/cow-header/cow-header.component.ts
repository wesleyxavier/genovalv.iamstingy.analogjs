import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MoneyBillComponent } from '../money-bill/money-bill.component';

export type CowMood = 'think' | 'idle' | 'win';

@Component({
  selector: 'app-cow-header',
  imports: [MoneyBillComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cow-header.component.html',
  styles: ':host { display: contents; }',
})
export class CowHeaderComponent {
  readonly mood = input.required<CowMood>();
}
