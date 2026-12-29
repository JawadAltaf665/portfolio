import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

/** Dark by default. The inline script in index.html applies a saved choice before first paint. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly theme = signal<Theme>(
    this.document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark',
  );
  readonly current = this.theme.asReadonly();

  /** Switches theme. The new one spreads out from the given point where the browser supports it. */
  toggle(x: number, y: number): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      this.document.documentElement.setAttribute('data-theme', next);
      this.theme.set(next);
      try {
        localStorage.setItem('theme', next);
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
    };

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !this.document.startViewTransition) return apply();

    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    this.document.startViewTransition(apply).ready.then(
      () =>
        this.document.documentElement.animate(
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 650,
            easing: 'cubic-bezier(0.3, 0, 0.1, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        ),
      () => undefined, // Skipped, for example in a background tab: the theme still changed.
    );
  }
}
