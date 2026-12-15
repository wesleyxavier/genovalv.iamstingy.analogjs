import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-crown-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './crown-icon.component.html',
  styles: ':host { display: contents; }',
})
export class CrownIconComponent {}
