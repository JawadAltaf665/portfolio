import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  viewChild,
} from '@angular/core';

import { ThemeService } from '../theme.service';
import type { StackScene, StackState } from './stack-scene';

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/**
 * The 3D stack behind the page. It reads scroll position from the sections marked
 * with `data-stack`, and stops rendering whenever it is not on screen.
 */
@Component({
  selector: 'app-stack',
  template: '<canvas #canvas aria-hidden="true"></canvas>',
  styles: `
    :host {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
      opacity: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Stack {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly theme = inject(ThemeService);
  private readonly destroyRef = inject(DestroyRef);
  private scene?: StackScene;
  private redraw = true;

  constructor() {
    effect(() => {
      // Read before the optional call: the scene is not loaded on the first run.
      const theme = this.theme.current();
      this.scene?.setTheme(theme);
      this.redraw = true;
    });
    afterNextRender(() => void this.start());
  }

  private async start(): Promise<void> {
    const canvas = this.canvas().nativeElement;
    // Three.js is the heaviest part of the page, so it loads after the text is readable.
    const { StackScene } = await import('./stack-scene');
    if (this.destroyRef.destroyed) return;

    let scene: StackScene;
    try {
      scene = new StackScene(canvas, this.theme.current());
    } catch {
      return; // No WebGL: the page reads fine without the stack.
    }
    this.scene = scene;

    const abort = new AbortController();
    const { signal } = abort;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const walk = document.querySelector<HTMLElement>('[data-stack="walk"]')!;
    const end = document.querySelector<HTMLElement>('[data-stack="end"]')!;

    const resize = () => {
      scene.resize(canvas.clientWidth, canvas.clientHeight);
      this.redraw = true;
    };
    resize();
    window.addEventListener('resize', resize, { signal });
    window.addEventListener('scroll', () => (this.redraw = true), { signal, passive: true });
    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse' || still.matches) return;
        scene.point((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1);
      },
      { signal, passive: true },
    );

    let frame = 0;
    let previous = performance.now();
    let seconds = 0;
    let position = Number.NaN;

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const delta = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      if (still.matches && !this.redraw) return;
      this.redraw = false;

      const viewport = window.innerHeight;
      const walkBox = walk.getBoundingClientRect();
      const steps = walk.children.length;
      // 0 when the first step fills the viewport, 1 at the second, and so on.
      const target = clamp((-walkBox.top / walkBox.height) * steps, -1, steps);
      const reveal = smooth(
        viewport - end.getBoundingClientRect().top,
        viewport * 0.35,
        viewport * 0.9,
      );
      const leave = 1 - smooth(target, steps - 0.75, steps - 0.3);

      const opacity = Math.max(leave, reveal);
      canvas.style.opacity = opacity.toFixed(3);
      if (opacity === 0) {
        position = target;
        return;
      }

      if (still.matches) {
        position = target;
        scene.intro = 1;
      } else {
        position = Number.isNaN(position)
          ? target
          : position + (target - position) * (1 - Math.exp(-7 * delta));
        scene.intro = Math.min(1, scene.intro + delta / 1.7);
        seconds += delta;
      }
      scene.render(
        reveal > leave ? endState(seconds, still.matches) : walkState(position),
        seconds,
        delta,
      );
    };
    frame = requestAnimationFrame(tick);

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(frame);
      abort.abort();
      scene.dispose();
    });
  }
}

/** Closed while the headline shows, then opening as the request reaches the first layer. */
function walkState(position: number): StackState {
  const open = smooth(position, -0.85, -0.1);
  return { explode: open, request: Math.min(position, 3.2), follow: open };
}

/** At the end of the page the stack is whole again and the response travels back up. */
function endState(seconds: number, still: boolean): StackState {
  const cycle = (seconds % 5) / 5;
  return { explode: 0, request: still ? -1 : 3.4 - smooth(cycle, 0.05, 0.75) * 4.6, follow: 0 };
}
