import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { SubmissionStepper } from '@shared/components/indicators/submission-stepper/submission-stepper';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import type { BookletDto } from '../../booklet.models';
import { BookletKeyDates } from '../booklet-key-dates/booklet-key-dates';

/** Estado de un cuadernillo: nivel, asesor, revisor, avance de los envíos y plazos (presentational). */
@Component({
  selector: 'app-booklet-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BookletKeyDates, DscDatePipe, StatusBadge, SubmissionStepper],
  host: { class: 'block' },
  templateUrl: './booklet-card.html',
})
export class BookletCard {
  /** Cuadernillo a mostrar. */
  readonly booklet = input.required<BookletDto>();

  protected readonly headingId = computed(() => `booklet-${this.booklet().id}-heading`);

  /** El cuadernillo sigue abierto: su dirigente está en vías de aprobación. */
  protected readonly active = computed(
    () => !['LEVEL_CONFIRMED', 'NOT_APPROVED'].includes(this.booklet().status),
  );
}
