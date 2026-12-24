import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { SubmissionBlocker } from '@core/models/submission-blocker';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SubmissionStepper } from '@shared/components/indicators/submission-stepper/submission-stepper';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { type AdvisoryDto, type BookletDto, isBookletClosed } from '../../booklet.models';
import { BookletKeyDates } from '../booklet-key-dates/booklet-key-dates';

/** Qué debe hacer el dirigente con su rama para que su asesor pueda hacer el primer envío. */
const BRANCH_NOTICES: Readonly<
  Record<SubmissionBlocker, { readonly title: string; readonly message: string }>
> = {
  BRANCH_MISSING: {
    title: 'Registra tu rama actual',
    message: 'Tu Asesor Personal de Formación la necesita para hacer el primer envío.',
  },
  BRANCH_UPDATE_PENDING: {
    title: 'Actualiza tu rama actual',
    message:
      'Tu Asesor Personal de Formación avisó que no es correcta. No podrá hacer el envío hasta que la cambies.',
  },
};

/** Estado de un cuadernillo: nivel, asesor, revisor, avance de los envíos y plazos (presentational). */
@Component({
  selector: 'app-booklet-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    BookletKeyDates,
    ButtonComponent,
    DscDatePipe,
    RouterLink,
    StatusBadge,
    SubmissionStepper,
  ],
  host: { class: 'block' },
  templateUrl: './booklet-card.html',
})
export class BookletCard {
  /** Cuadernillo a mostrar. */
  readonly booklet = input.required<BookletDto>();

  /** Destaca el cuadernillo que abrió un enlace. */
  readonly highlighted = input(false);

  /** Oculta el botón de elegir otro asesor mientras el selector ya está abierto para este cuadernillo. */
  readonly choosingAnotherAdvisor = input(false);

  /** El dirigente pidió terminar el vínculo activo con su Asesor Personal de Formación. */
  readonly terminateAdvisory = output<AdvisoryDto>();

  /** El dirigente pidió elegir otro Asesor Personal de Formación tras un rechazo, una cancelación o un término. */
  readonly chooseAdvisor = output<BookletDto>();

  protected readonly branchNotices = BRANCH_NOTICES;

  protected readonly headingId = computed(() => `booklet-${this.booklet().id}-heading`);

  /** El cuadernillo sigue abierto: su dirigente está en vías de aprobación. */
  protected readonly active = computed(
    () => !isBookletClosed(this.booklet().status),
  );

  /** Vínculo activo que el dirigente puede terminar. */
  protected readonly activeAdvisory = computed<AdvisoryDto | null>(() => {
    const advisory = this.booklet().advisory;
    return this.active() && advisory?.status === 'ACCEPTED' ? advisory : null;
  });

  /** El cuadernillo quedó sin vínculo vigente ni solicitud pendiente: debe elegir otro asesor. */
  protected readonly needsNewAdvisor = computed(() => {
    const { advisory } = this.booklet();
    return (
      this.active() &&
      advisory?.status !== 'REQUESTED' &&
      advisory?.status !== 'ACCEPTED'
    );
  });

  /** Motivo registrado al terminar el último vínculo, si existe. */
  protected readonly terminationReason = computed<string | null>(() => {
    const advisory = this.booklet().advisory;
    if (advisory?.status !== 'TERMINATED') {
      return null;
    }
    const lastTermination = [...advisory.changes]
      .reverse()
      .find((change) => change.status === 'TERMINATED');
    const reason = lastTermination?.reason?.trim();
    return reason || null;
  });
}
