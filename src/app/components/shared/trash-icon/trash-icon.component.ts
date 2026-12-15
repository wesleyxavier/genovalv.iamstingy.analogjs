import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-trash-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './trash-icon.component.html',
  styles: ':host { display: contents; }',
})
export class TrashIconComponent {}
