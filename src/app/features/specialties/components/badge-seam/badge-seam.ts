import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  viewChild,
} from '@angular/core';

import { BADGE_EASING, canAnimate } from '../../services/motion';
import type { ProgressSummary } from '../../services/specialty-progress.service';
import { badgeUrl } from '../../services/specialty-urls';
import type { Specialty, SpecialtyBranchCode } from '../../specialty.models';

/** Lienzo, tamaño de la insignia y contorno de la costura según la forma oficial de cada rama. */
const SHAPES: Readonly<
  Record<SpecialtyBranchCode, { viewBox: string; width: number; height: number; outline: string }>
> = {
  CUBS: {
    viewBox: '-10 -9 110 92',
    width: 90,
    height: 73,
    outline: 'M1-4H89Q98-4 94 4L50 74Q45 81 40 74L-4 4Q-8-4 1-4Z',
  },
  SCOUTS: {
    viewBox: '-9 -9 103 103',
    width: 85,
    height: 85,
    outline: 'M42.5-4.5a47 47 0 0 1 0 94a47 47 0 0 1 0-94Z',
  },
};

const STITCH_LENGTH = 0.6;
const THREAD_MS = 380;

/**
 * Insignia que se cose puntada a puntada: una por requisito marcado (presentational).
 *
 * @remarks
 * Decorativa: el avance se comunica con el texto que la acompaña.
 */
@Component({
  selector: 'app-badge-seam',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'aria-hidden': 'true' },
  template: `
    <svg
      data-testid="badge-seam"
      class="size-full overflow-visible"
      [attr.viewBox]="shape().viewBox"
    >
      <image
        #badge
        class="origin-center transform-fill"
        [attr.href]="src()"
        [attr.width]="shape().width"
        [attr.height]="shape().height"
      />
      <path #outline fill="none" [attr.d]="shape().outline" />
      @for (stitch of stitches(); track $index) {
        <path
          data-testid="stitch"
          [attr.data-sewn]="stitch.sewn"
          fill="none"
          stroke-width="4.5"
          stroke-linecap="round"
          class="transition-[stroke-dasharray,stroke] duration-300 ease-out motion-reduce:transition-none"
          [class]="stitch.color"
          [attr.d]="shape().outline"
          [attr.pathLength]="summary().total"
          [style.stroke-dasharray]="stitch.dash"
          [style.stroke-dashoffset]="stitch.offset"
        />
      }
    </svg>
    <span
      #thread
      class="pointer-events-none fixed top-0 left-0 -mt-0.75 -ml-2.5 h-1.5 w-5 rounded-full bg-dsc-primary-hover opacity-0"
    ></span>
  `,
})
export class BadgeSeam {
  readonly specialty = input.required<Specialty>();
  readonly summary = input.required<ProgressSummary>();

  private readonly badge = viewChild.required<ElementRef<SVGImageElement>>('badge');
  private readonly outline = viewChild.required<ElementRef<SVGPathElement>>('outline');
  private readonly thread = viewChild.required<ElementRef<HTMLElement>>('thread');

  protected readonly src = computed(() => badgeUrl(this.specialty()));
  protected readonly shape = computed(() => SHAPES[this.specialty().branch]);

  protected readonly stitches = computed(() => {
    const { marked, total, state } = this.summary();
    const sewnColor = state === 'all-marked' ? 'stroke-dsc-success' : 'stroke-dsc-primary-hover';
    return Array.from({ length: total }, (_, index) => {
      const sewn = index < marked;
      return {
        sewn,
        color: sewn ? `${sewnColor} motion-safe:delay-300` : 'stroke-dsc-muted/60',
        dash: `${sewn ? STITCH_LENGTH : 0} ${total}`,
        offset: -(index + (1 - STITCH_LENGTH) / 2),
      };
    });
  });

  /**
   * Lleva el hilo desde la casilla recién marcada hasta su puntada y tira de la insignia.
   *
   * @param source - Casilla que se acaba de marcar, con el resumen ya actualizado.
   */
  sew(source: Element): void {
    if (!canAnimate()) return;
    const { marked, total, state } = this.summary();
    const outline = this.outline().nativeElement;
    const matrix = outline.getScreenCTM();
    if (!matrix) return;

    const from = source.getBoundingClientRect();
    const x = from.x + from.width / 2;
    const y = from.y + from.height / 2;
    const to = outline
      .getPointAtLength((outline.getTotalLength() * (marked - 0.5)) / total)
      .matrixTransform(matrix);
    const bend = Math.min(80, Math.abs(y - to.y) / 3);
    this.thread().nativeElement.animate(
      [
        { opacity: 1, transform: `translate(${x}px, ${y}px) rotate(0deg) scale(0.4)` },
        {
          opacity: 1,
          transform: `translate(${(x + to.x) / 2 + bend}px, ${(y + to.y) / 2}px) rotate(-70deg)`,
        },
        { opacity: 1, transform: `translate(${to.x}px, ${to.y}px) rotate(-150deg) scale(0.5)` },
      ],
      { duration: THREAD_MS, easing: 'ease-in-out' },
    );

    const complete = state === 'all-marked';
    this.badge().nativeElement.animate(
      complete
        ? [
            { transform: 'none' },
            { transform: 'scale(1.3) rotate(-14deg)', offset: 0.3 },
            { transform: 'scale(1.15) rotate(8deg)', offset: 0.6 },
            { transform: 'none' },
          ]
        : [
            { transform: 'none' },
            { transform: 'scale(0.88) rotate(-5deg)', offset: 0.35 },
            { transform: 'none' },
          ],
      { duration: complete ? 800 : 350, delay: THREAD_MS - 60, easing: BADGE_EASING },
    );
  }
}
