import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-dashed-ellipse',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashed-ellipse.component.html',
  styles: ':host { display: contents; }',
})
export class DashedEllipseComponent {}
