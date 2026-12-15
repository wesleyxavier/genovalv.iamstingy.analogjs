import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IndexPage } from './pages/index.page';

@Component({
  selector: 'app-root',
  imports: [IndexPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<app-index-page />',
})
export class App {}
