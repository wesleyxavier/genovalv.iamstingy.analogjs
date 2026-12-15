import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-watermark',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './watermark.component.html',
  styles: ':host { display: contents; }',
})
export class WatermarkComponent {}
