import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import { BadgeFlightService } from '../../services/badge-flight.service';
import { BADGE_EASING, canAnimate } from '../../services/motion';
import { RANDOM_SOURCE, drawStrip, pickRandom } from '../../services/random-specialty';
import { specialtyPath } from '../../services/specialty-urls';
import type { Specialty } from '../../specialty.models';
import { SpecialtyBadge } from '../specialty-badge/specialty-badge';
import { SurpriseDrawSession } from './surprise-draw';

/** Insignias que pasan antes de la elegida. */
const STRIP_LENGTH = 16;

/**
 * Botón que abre una ficha al azar entre las recibidas, sin usar historial ni progreso.
 *
 * @remarks
 * Las insignias desfilan hasta detenerse en la elegida. Con movimiento reducido abre la ficha
 * directamente.
 */
@Component({
  selector: 'app-surprise-me',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, SpecialtyBadge],
  host: { class: 'block' },
  template: `
    <app-button
      data-testid="surprise-me"
      variant="outline"
      size="lg"
      label="¡Sorpréndeme!"
      (clicked)="open()"
    />
    @if (draw(); as current) {
      <app-dialog size="sm" closeLabel="Cancelar" [open]="true" (closed)="cancel()">
        <h2 dialog-header data-testid="surprise-result" class="m-0" aria-live="polite">
          {{ landed() ? current.chosen.name : '¿Cuál te tocará?' }}
        </h2>
        <div
          #lane
          data-testid="surprise-draw"
          class="overflow-hidden mask-x-from-70% mask-x-to-100% py-6"
          aria-hidden="true"
        >
          <div #strip class="relative flex w-max">
            @for (item of current.strip; track $index) {
              <span
                class="block px-3 transition-opacity duration-200"
                [class.opacity-0]="landed() && $index !== current.stop"
              >
                <app-specialty-badge class="size-28" [specialty]="item" decorative />
              </span>
            }
          </div>
        </div>
        <app-button dialog-footer data-testid="surprise-skip" (clicked)="skip()">Ver ya</app-button>
      </app-dialog>
    }
  `,
})
export class SurpriseMe {
  private readonly router = inject(Router);
  private readonly random = inject(RANDOM_SOURCE);
  private readonly flight = inject(BadgeFlightService);
  private readonly injector = inject(Injector);

  /** Fichas publicadas de la rama. */
  readonly specialties = input.required<readonly Specialty[]>();

  protected readonly draw = signal<{
    readonly chosen: Specialty;
    readonly strip: readonly Specialty[];
    readonly stop: number;
  } | null>(null);

  protected readonly landed = signal(false);
  private session: SurpriseDrawSession<Specialty> | null = null;

  private readonly lane = viewChild<ElementRef<HTMLElement>>('lane');
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  protected open(): void {
    this.cancel();
    const chosen = pickRandom(this.specialties(), this.random);
    if (!chosen) return;
    const session = new SurpriseDrawSession(chosen, {
      onOpen: (specialty) => {
        this.clearDraw(session);
        void this.router.navigateByUrl(specialtyPath(specialty));
      },
      onCancel: () => this.clearDraw(session),
    });
    this.session = session;
    if (this.specialties().length === 1 || !canAnimate()) {
      session.open();
      return;
    }
    this.landed.set(false);
    this.draw.set({ chosen, ...drawStrip(this.specialties(), chosen, STRIP_LENGTH, this.random) });
    afterNextRender(() => void this.play(session), { injector: this.injector });
  }

  protected skip(): void {
    this.session?.open();
  }

  protected cancel(): void {
    this.session?.cancel();
  }

  private clearDraw(session: SurpriseDrawSession<Specialty>): void {
    if (this.session !== session) return;
    this.session = null;
    this.draw.set(null);
    this.landed.set(false);
  }

  private async play(session: SurpriseDrawSession<Specialty>): Promise<void> {
    const draw = this.draw();
    const lane = this.lane()?.nativeElement;
    const strip = this.strip()?.nativeElement;
    const stopCell = strip?.children[draw?.stop ?? -1] as HTMLElement | undefined;
    const badge = stopCell?.firstElementChild;
    if (!draw || !lane || !strip || !stopCell || !badge) {
      session.open();
      return;
    }
    const centre = (index: number) => {
      const cell = strip.children[index] as HTMLElement;
      return `translateX(${lane.clientWidth / 2 - cell.offsetLeft - cell.offsetWidth / 2}px)`;
    };
    await session.play({
      parade: () =>
        strip.animate([{ transform: centre(1) }, { transform: centre(draw.stop) }], {
          duration: 2000,
          easing: 'cubic-bezier(0.3, 0.35, 0.4, 1)',
          fill: 'forwards',
        }),
      onLanded: () => {
        if (this.session === session) this.landed.set(true);
      },
      celebration: () =>
        badge.animate(
          [
            { transform: 'none' },
            { transform: 'scale(1.3) rotate(-8deg)', offset: 0.25 },
            { transform: 'scale(1.2)', offset: 0.5 },
            { transform: 'scale(1.2)' },
          ],
          { duration: 900, easing: BADGE_EASING, fill: 'forwards' },
        ),
      onDepart: () => this.flight.depart(draw.chosen, badge),
    });
  }
}
