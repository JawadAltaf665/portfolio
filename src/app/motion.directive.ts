import { DestroyRef, Directive, ElementRef, afterNextRender, inject, input } from '@angular/core';

/** What an element does as it scrolls through the viewport. */
export type Motion =
  /** Swings up from lying flat. */
  | 'tilt'
  /** Fades in, holds, and fades out before it crosses the 3D stack. */
  | 'pass'
  /** Fades out on the way up. */
  | 'leave'
  /** Drives a `--grow` custom property from 0 to 1. */
  | 'grow';

/**
 * Ties an element to scroll position with GSAP. Without JavaScript, or when the visitor
 * prefers reduced motion, the element simply keeps its finished state.
 */
@Directive({ selector: '[appMotion]' })
export class MotionDirective {
  readonly appMotion = input.required<Motion>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => void this.start());
  }

  private async start(): Promise<void> {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
    ]);
    if (this.destroyRef.destroyed) return;
    gsap.registerPlugin(ScrollTrigger);

    const trigger = this.element;
    const context = gsap.context(() => {
      switch (this.appMotion()) {
        case 'tilt':
          gsap.fromTo(
            trigger,
            {
              rotationX: 38,
              y: 60,
              scale: 0.92,
              transformPerspective: 1400,
              transformOrigin: '50% 100%',
            },
            {
              rotationX: 0,
              y: 0,
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: trigger.parentElement,
                start: 'top 100%',
                end: 'top 35%',
                scrub: 0.6,
              },
            },
          );
          break;
        case 'pass':
          // Timed by the full-height parent, so the text is solid when its step fills the screen.
          gsap
            .timeline({
              scrollTrigger: {
                trigger: trigger.parentElement,
                start: 'top 45%',
                end: 'bottom 55%',
                scrub: true,
              },
            })
            .fromTo(trigger, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none' })
            .to(trigger, { opacity: 0, duration: 0.3, ease: 'none' }, 0.7);
          break;
        case 'leave':
          gsap.to(trigger, {
            opacity: 0,
            ease: 'none',
            scrollTrigger: { trigger, start: 'top top', end: '45% top', scrub: true },
          });
          break;
        case 'grow':
          gsap.fromTo(
            trigger,
            { '--grow': 0 },
            {
              '--grow': 1,
              duration: 1.3,
              ease: 'power3.out',
              scrollTrigger: { trigger, start: 'top 75%', once: true },
            },
          );
      }
    });
    this.destroyRef.onDestroy(() => context.revert());
  }
}
