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

import { NotificationToastService } from '@core/services/notification-toast.service';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  PersonSearch,
  type PersonSearchOption,
} from '@shared/components/form-controls/person-search/person-search';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import type { MembershipDto } from '../../review-commission.models';
import { ReviewCommissionService } from '../../services/review-commission.service';

/** Invitación de un dirigente elegible a la Comisión Revisora: búsqueda, confirmación y envío. */
@Component({
  selector: 'app-member-invite',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, PersonSearch],
  host: { class: 'block' },
  templateUrl: './member-invite.html',
})
export class MemberInvite {
  private readonly service = inject(ReviewCommissionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Miembros e invitaciones actuales: cuando cambian, los elegibles se vuelven a pedir. */
  readonly memberships = input.required<readonly MembershipDto[]>();

  /** Se envió la invitación o la API la rechazó: la lista quedó desactualizada. */
  readonly changed = output<void>();

  protected readonly query = signal('');
  protected readonly selected = signal<PersonSearchOption | null>(null);
  protected readonly confirming = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal('');

  protected readonly results = rxResource({
    params: () => ({ search: this.query(), memberships: this.memberships() }),
    stream: ({ params }) => this.service.searchCandidates(params.search),
  });

  protected readonly candidates = computed<readonly PersonSearchOption[]>(() =>
    this.results.hasValue()
      ? this.results.value().map(({ personId, fullName, scoutGroup }) =>
          scoutGroup ? { personId, fullName, secondaryText: scoutGroup } : { personId, fullName },
        )
      : [],
  );

  /** No queda ningún dirigente elegible (no es una búsqueda sin resultados). */
  protected readonly noCandidates = computed(
    () => !this.query() && this.results.hasValue() && this.candidates().length === 0,
  );

  protected readonly searchError = computed(() => {
    const error = this.results.error();
    return error
      ? problemDetailMessage(error, 'No se pudo cargar la lista de dirigentes. Inténtalo de nuevo.')
      : '';
  });

  protected choose(candidate: PersonSearchOption): void {
    this.selected.set(candidate);
    this.submitError.set('');
    this.confirming.set(true);
  }

  protected close(): void {
    if (!this.submitting()) {
      this.confirming.set(false);
    }
  }

  protected submit(): void {
    const candidate = this.selected();
    if (!candidate || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.submitError.set('');
    this.service
      .invite(candidate.personId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toasts.success(`Invitación enviada a ${candidate.fullName}.`);
          this.finish();
        },
        error: (error: unknown) => {
          const message = problemDetailMessage(
            error,
            'No se pudo enviar la invitación. Inténtalo de nuevo.',
          );
          if (isRetryableHttpError(error)) {
            this.submitting.set(false);
            this.submitError.set(message);
            return;
          }
          this.toasts.error(message);
          this.finish();
        },
      });
  }

  private finish(): void {
    this.submitting.set(false);
    this.confirming.set(false);
    this.changed.emit();
  }
}
