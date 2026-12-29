import { ChangeDetectionStrategy, Component } from '@angular/core';

import { ieltsModules } from '../content';
import { MotionDirective } from '../motion.directive';

/** The domain layer of IELTS LMS AI as solid bars, one per module. */
@Component({
  selector: 'app-module-map',
  imports: [MotionDirective],
  template: `
    <figure>
      <ul appMotion="grow">
        @for (item of modules; track item.name) {
          <li>
            <span>{{ item.name }}</span>
            <span class="track"><i [style.--share]="item.files / largest"></i></span>
            <span class="count">{{ item.files }}</span>
          </li>
        }
      </ul>
      <figcaption>Source files in each domain module</figcaption>
    </figure>
  `,
  styleUrl: './module-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModuleMap {
  protected readonly modules = ieltsModules;
  protected readonly largest = Math.max(...ieltsModules.map((item) => item.files));
}
