import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-close-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './close-icon.component.html',
  styles: ':host { display: contents; }',
})
export class CloseIconComponent {}
