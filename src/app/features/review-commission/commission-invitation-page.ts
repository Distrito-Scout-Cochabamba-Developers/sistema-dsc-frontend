import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CapabilitiesService } from '@core/services/capabilities.service';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { effectiveStatus } from './review-commission.models';
import { ReviewCommissionService } from './services/review-commission.service';

/** Desenlace de la invitación, listo para pintar. */
interface InvitationResult {
  readonly kind: 'accepted' | 'rejected' | 'expired' | 'unavailable';
  readonly variant: StateCardVariant;
  readonly title: string;
  readonly message: string;
}

const ACCEPTED: InvitationResult = {
  kind: 'accepted',
  variant: 'success',
  title: 'Ya eres miembro de la Comisión Revisora',
  message: 'Recibirás una notificación cuando se te asigne un cuadernillo para revisar.',
};

const REJECTED: InvitationResult = {
  kind: 'rejected',
  variant: 'info',
  title: 'Rechazaste la invitación',
  message: 'Si cambias de opinión, pide al Responsable de Formación Distrital otra invitación.',
};

const EXPIRED: InvitationResult = {
  kind: 'expired',
  variant: 'info',
  title: 'La invitación venció',
  message:
    'El plazo para responder terminó. Si quieres participar, pide al Responsable de Formación Distrital otra invitación.',
};

/** `setTimeout` no admite esperas mayores (unos 24 días). */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/**
 * Respuesta del dirigente invitado a la Comisión Revisora, a la que llega desde la notificación.
 * Una invitación vencida o ya respondida se explica en lugar de ofrecer acciones que fallarían,
 * también si vence con la pantalla abierta.
 */
@Component({
  selector: 'app-commission-invitation-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DialogComponent,
    DscDatePipe,
    EmptyStateComponent,
    SkeletonComponent,
    StateCard,
  ],
  templateUrl: './commission-invitation-page.html',
})
export class CommissionInvitationPage {
  private readonly service = inject(ReviewCommissionService);
  private readonly capabilities = inject(CapabilitiesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly resource = refreshableResource({ stream: () => this.service.getMyInvitations() });

  /** Respuesta que se está enviando. */
  protected readonly submitting = signal<'accept' | 'reject' | null>(null);
  protected readonly confirmingRejection = signal(false);
  protected readonly submitError = signal('');
  /** Invitación pendiente: la API admite como máximo una abierta por persona. */
  protected readonly invitation = computed(() =>
    this.resource.hasValue() ? (this.resource.value()[0] ?? null) : null,
  );

  /** Respuesta dada; se conserva al actualizar, salvo que llegue otra invitación. */
  private readonly answered = linkedSignal<number | null, InvitationResult | null>({
    source: () => this.invitation()?.id ?? null,
    computation: (id, previous) =>
      previous && (id === null || id === previous.source) ? previous.value : null,
  });

  protected readonly invitedBy = computed(
    () => this.invitation()?.changes[0]?.changedBy?.fullName ?? 'El Responsable de Formación Distrital',
  );

  /** Momento con el que se decide si la invitación venció; se actualiza al llegar el plazo. */
  private readonly now = linkedSignal({ source: this.invitation, computation: () => Date.now() });

  private readonly expired = computed(() => {
    const invitation = this.invitation();
    return invitation !== null && effectiveStatus(invitation, this.now()) === 'EXPIRED';
  });

  /** Desenlace a mostrar; con una respuesta en curso, decide la API. */
  protected readonly result = computed<InvitationResult | null>(
    () => this.answered() ?? (this.expired() && !this.submitting() ? EXPIRED : null),
  );

  protected readonly loadError = computed(() => {
    const error = this.resource.error();
    return error ? problemDetailMessage(error, 'Revisa tu conexión e inténtalo de nuevo.') : '';
  });

  constructor() {
    effect((onCleanup) => {
      const invitation = this.invitation();
      // Al leer `now` se programa otra espera si el plazo no cabía en la anterior.
      this.now();
      if (!invitation || this.expired()) {
        return;
      }
      const remaining = Date.parse(invitation.expiresAt) - Date.now();
      const timer = setTimeout(
        () => this.now.set(Date.now()),
        Math.min(remaining, MAX_TIMEOUT_MS),
      );
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** Vuelve a pedir la invitación. */
  protected reload(): void {
    this.resource.reload();
  }

  protected closeRejection(): void {
    if (!this.submitting()) {
      this.confirmingRejection.set(false);
    }
  }

  protected respond(answer: 'accept' | 'reject'): void {
    const invitation = this.invitation();
    if (!invitation || this.submitting()) {
      return;
    }
    // El temporizador se atrasa si el equipo estuvo suspendido.
    this.now.set(Date.now());
    if (this.expired()) {
      this.confirmingRejection.set(false);
      return;
    }
    this.submitting.set(answer);
    this.submitError.set('');
    this.service
      .respond(invitation.id, answer)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.finish(answer === 'accept' ? ACCEPTED : REJECTED);
          if (answer === 'accept') {
            this.capabilities.refresh();
          }
        },
        error: (error: unknown) => this.onError(error),
      });
  }

  private onError(error: unknown): void {
    if (isRetryableHttpError(error)) {
      this.finish(null);
      this.submitError.set(
        problemDetailMessage(error, 'No se pudo enviar tu respuesta. Inténtalo de nuevo.'),
      );
      return;
    }
    this.finish({
      kind: 'unavailable',
      variant: 'info',
      title: 'Ya no puedes responder esta invitación',
      message: problemDetailMessage(error, 'La invitación venció o ya fue respondida.'),
    });
    this.reload();
  }

  private finish(result: InvitationResult | null): void {
    this.submitting.set(null);
    this.confirmingRejection.set(false);
    this.answered.set(result);
  }
}
