import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ComparisonType } from '../../../domain/models';

@Component({
  selector: 'app-type-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './type-icon.component.html',
  styles: ':host { display: contents; }',
})
export class TypeIconComponent {
  readonly type = input.required<ComparisonType>();
}
