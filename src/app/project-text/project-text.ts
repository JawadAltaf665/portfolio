import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import type { Project } from '../content';

@Component({
  selector: 'app-project-text',
  template: `
    <h3>{{ project().name }}</h3>
    <p>{{ project().text }}</p>
    <ul class="tools" aria-label="Built with">
      @for (tool of project().tools; track tool) {
        <li>{{ tool }}</li>
      }
    </ul>
    @if (project().links.length) {
      <ul class="links">
        @for (link of project().links; track link.href) {
          <li>
            <a
              [href]="link.href"
              target="_blank"
              rel="noopener"
              [attr.aria-label]="project().name + ': ' + link.label"
            >
              {{ link.label }}
            </a>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    h3 {
      font-size: clamp(2rem, 3.4vw, 3rem);
    }
    p {
      margin-top: 1.25rem;
      max-width: 34rem;
    }
    ul {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem 1.25rem;
    }
    .tools {
      margin-top: 1.25rem;
      color: var(--mute);
    }
    .links {
      margin-top: 1.5rem;
      gap: 0.5rem 1.75rem;
    }
    a {
      display: inline-block;
      padding: 0.35rem 0;
      font-weight: 550;
      text-decoration: underline 2px var(--signal);
      text-underline-offset: 0.35em;
      transition: text-underline-offset 0.2s;
    }
    a:hover {
      text-underline-offset: 0.2em;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectText {
  readonly project = input.required<Project>();
}
