import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-calc-wheel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './calc-wheel.component.html',
  styles: ':host { display: contents; }',
})
export class CalcWheelComponent {}
