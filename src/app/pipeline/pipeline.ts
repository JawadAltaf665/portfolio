import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { hiringStages } from '../content';

const UNIT = 92;
const COS = Math.cos(Math.PI / 6);
const STEP = 1.3;

/** Isometric projection of a point in unit space to SVG coordinates. */
const project = (x: number, y: number, z: number) => [
  (x - y) * COS * UNIT,
  ((x + y) * 0.5 - z) * UNIT,
];

const face = (...points: [number, number, number][]) =>
  points
    .map((p) =>
      project(...p)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ');

/** The three visible faces of a box whose lowest corner is at (x, y, z). */
function box(x: number, y: number, z: number, w: number, d: number, h: number) {
  const [X, Y, Z] = [x + w, y + d, z + h];
  return {
    top: face([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]),
    left: face([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]),
    right: face([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]),
  };
}

/** A small working model of the hiring pipeline: move the candidate from stage to stage. */
@Component({
  selector: 'app-pipeline',
  templateUrl: './pipeline.html',
  styleUrl: './pipeline.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pipeline {
  protected readonly stages = hiringStages.map((stage, i) => ({
    ...stage,
    // Each platform is a little taller than the one before it.
    platform: box(0, -i * STEP, 0, 1, 1, 0.22 + i * 0.13),
  }));
  protected readonly card = box(0.42, 0.14, 0.22, 0.13, 0.72, 0.92);
  /** Maps flat drawing coordinates onto the card's front face. */
  protected readonly cardFace = (() => {
    const [x, y] = project(0.55, 0.86, 1.14);
    return `matrix(${COS} -0.5 0 1 ${x.toFixed(1)} ${y.toFixed(1)})`;
  })();

  protected readonly index = signal(0);
  protected readonly stage = computed(() => this.stages[this.index()]);
  protected readonly offset = computed(() => {
    const i = this.index();
    const [x, y] = project(0, -i * STEP, i * 0.13);
    return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly hop = viewChild.required<ElementRef<SVGGElement>>('hop');
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          this.play();
        },
        { threshold: 0.6 },
      );
      observer.observe(this.host);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        this.stop();
      });
    });
  }

  protected choose(index: number): void {
    this.stop();
    this.move(index);
  }

  /** Walks through every stage once, until the visitor takes over. */
  private play(): void {
    if (this.timer !== undefined || this.index() !== 0) return;
    this.timer = setInterval(() => {
      this.move(this.index() + 1);
      if (this.index() === this.stages.length - 1) this.stop();
    }, 1500);
  }

  private stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  private move(index: number): void {
    if (index === this.index()) return;
    this.index.set(index);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.hop().nativeElement.animate(
      { transform: ['translateY(0)', 'translateY(-46px)', 'translateY(0)'] },
      { duration: 620, easing: 'ease-in-out' },
    );
  }
}
