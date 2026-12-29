import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import * as content from './content';
import { ModuleMap } from './module-map/module-map';
import { MotionDirective } from './motion.directive';
import { Pipeline } from './pipeline/pipeline';
import { ProjectText } from './project-text/project-text';
import { Stack } from './stack/stack';
import { ThemeService } from './theme.service';

@Component({
  selector: 'app-root',
  imports: [ModuleMap, MotionDirective, Pipeline, ProjectText, Stack],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly content = content;
  protected readonly theme = inject(ThemeService);

  protected toggleTheme(event: Event): void {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.theme.toggle(box.left + box.width / 2, box.top + box.height / 2);
  }
}
