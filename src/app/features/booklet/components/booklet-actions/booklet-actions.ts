import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Observable } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { RadioGroupComponent } from '@shared/components/form-controls/radio-group/radio-group.component';
import { TextareaComponent } from '@shared/components/form-controls/textarea/textarea.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';

import {
  ReviewerNotEligibleError,
  bookletErrorMessage,
  isBookletForbiddenError,
  isOutdatedBookletError,
} from '../../booklet.errors';
import type { BookletDetailDto, BookletDto } from '../../booklet.models';
import { BookletService } from '../../services/booklet.service';

/** Acciones del Responsable de Formación Distrital sobre un cuadernillo activo. */
@Component({
  selector: 'app-booklet-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DialogComponent,
    RadioGroupComponent,
    ReasonDialogComponent,
    TextareaComponent,
  ],
  host: { class: 'contents' },
  templateUrl: './booklet-actions.html',
})
export class BookletActions {
  /** Estado que el Responsable tiene a la vista. */
  readonly detail = input.required<BookletDetailDto>();
  /** La página debe consultar de nuevo el detalle. */
  readonly refresh = output<void>();

  private readonly service = inject(BookletService);
  private readonly toast = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly closing = signal(false);
  protected readonly assigning = signal(false);
  protected readonly reviewer = signal('');
  protected readonly reason = signal('');
  protected readonly reassignable = computed(
    () =>
      this.detail().booklet.status !== 'THIRD_SUBMISSION_APPROVED' &&
      this.detail().submissions.some((item) => item.number === 1),
  );
  protected readonly candidates = rxResource({
    params: () => (this.assigning() ? this.detail().booklet.id : undefined),
    stream: ({ params }) => this.service.getReviewerCandidates(params),
  });
  protected readonly options = computed(() =>
    this.candidates.hasValue()
      ? this.candidates.value().map((person) => ({
          value: String(person.personId),
          label: person.fullName,
          badge: `Revisiones activas: ${person.activeReviews}`,
          description: `${person.scoutGroup || 'Sin grupo scout'}${person.sameScoutGroup ? ' (mismo grupo)' : ''} · Dirigió la rama: ${person.ledBranch ? 'sí' : 'no'}`,
        }))
      : [],
  );
  protected readonly loadError = computed(() =>
    isBookletForbiddenError(this.candidates.error())
      ? 'No tienes permiso para consultar los candidatos.'
      : bookletErrorMessage(this.candidates.error(), 'No se pudieron cargar los candidatos.'),
  );
  protected readonly canConfirm = computed(() => {
    const length = this.reason().trim().length;
    return (
      !this.busy() &&
      length > 0 &&
      length <= 255 &&
      this.options().some((item) => item.value === this.reviewer())
    );
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected close(): void {
    this.closing.set(false);
    this.assigning.set(false);
    this.reviewer.set('');
    this.reason.set('');
    this.error.set('');
  }

  protected markNotApproved(reason: string): void {
    this.save(
      this.service.markNotApproved(this.detail().booklet.id, reason),
      'Cuadernillo cerrado como no aprobado.',
    );
  }

  /** Envía la asignación vista, incluso si todavía está pendiente de aceptación. */
  protected reassign(): void {
    if (!this.canConfirm()) return;
    const { booklet, reviewAssignments } = this.detail();
    const current = reviewAssignments.find(
      (item) => item.status === 'PENDING' || item.status === 'ACCEPTED',
    );
    this.save(
      this.service.reassignReviewer(booklet.id, {
        reviewerPersonId: Number(this.reviewer()),
        expectedAssignmentId: current?.id ?? null,
        reason: this.reason().trim(),
      }),
      'Revisor asignado. Queda pendiente su aceptación.',
    );
  }

  /** Evita duplicados y descarta la vista si la autorización o el estado cambiaron. */
  private save(request: Observable<BookletDto>, success: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.toast.success(success);
        this.refresh.emit();
      },
      error: (error: unknown) => {
        if (isOutdatedBookletError(error)) {
          this.toast.error(
            isBookletForbiddenError(error)
              ? 'No tienes permiso para realizar esta acción.'
              : 'El cuadernillo cambió. Revisa el detalle actualizado.',
          );
          this.refresh.emit();
          return;
        }
        this.busy.set(false);
        if (error instanceof ReviewerNotEligibleError) {
          const rejected = Number(this.reviewer());
          this.candidates.update((items) => items?.filter((item) => item.personId !== rejected));
          this.reviewer.set('');
        }
        this.error.set(
          bookletErrorMessage(error, 'No se pudo guardar. Revisa los datos e inténtalo de nuevo.'),
        );
      },
    });
  }
}
