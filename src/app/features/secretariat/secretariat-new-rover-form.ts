import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { apiUrl } from '@core/utils/api-url.utils';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  EXTENSION_REQUIRED_TYPE,
  enrollmentConflictMessage,
  problemType,
} from './secretariat-enrollment-messages';

/** Resultado que el panel anfitrión debe reflejar; nunca incluye datos personales. */
export type NewRoverOutcome =
  | 'enrolled'
  | 'person-exists'
  | 'extension-required'
  | 'unauthorized'
  | 'forbidden'
  | 'uncertain';

/**
 * Alta mínima de un Rover sin cuenta (#160). Perfil e inscripción los guarda el servidor
 * juntos o ninguno; no solicita ni crea credenciales, afiliación, rama ni rol.
 */
@Component({
  selector: 'app-secretariat-new-rover-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TextFieldComponent, ButtonComponent],
  templateUrl: './secretariat-new-rover-form.html',
})
export class SecretariatNewRoverForm {
  private readonly http = inject(HttpClient);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  /** Programación elegida en el panel. */
  readonly sessionId = input.required<string>();
  /** Carnet de Identidad ya buscado sin coincidencias. */
  readonly ci = input.required<string>();
  /** Complemento usado en la búsqueda, si lo hubo. */
  readonly extension = input<string>('');
  readonly finished = output<NewRoverOutcome>();
  protected readonly firstName = signal('');
  protected readonly lastName = signal('');
  protected readonly phone = signal('');
  protected readonly busy = signal(false);
  protected readonly message = signal('');

  /** Envía una sola solicitud; un conflicto de negocio permite corregir y reintentar. */
  protected submit(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    const firstName = this.firstName().trim();
    const lastName = this.lastName().trim();
    const phone = this.phone().trim();
    if (!firstName || !lastName) {
      this.message.set('Ingresa nombres y apellidos para registrar al Rover.');
      return;
    }
    this.busy.set(true);
    this.message.set('');
    const extension = this.extension();
    this.http
      .post(apiUrl(`/api/v1/secretariat/sessions/${this.sessionId()}/rover-enrollments`), {
        ci: this.ci(),
        ...(extension ? { extension } : {}),
        firstName,
        lastName,
        ...(phone ? { phone } : {}),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.finished.emit('enrolled'),
        error: (error: unknown) => this.fail(error),
      });
  }

  private fail(error: unknown): void {
    this.busy.set(false);
    if (!(error instanceof HttpErrorResponse)) return this.finished.emit('uncertain');
    if (error.status === 401) return this.finished.emit('unauthorized');
    if (error.status === 403) return this.finished.emit('forbidden');
    if (error.status === 400) {
      this.message.set('Revisa el Carnet de Identidad, los nombres, los apellidos y el celular.');
      return;
    }
    if (error.status === 409) {
      const type = problemType(error);
      if (type === 'urn:dsc:enrollment:person-exists') return this.finished.emit('person-exists');
      if (type === EXTENSION_REQUIRED_TYPE) return this.finished.emit('extension-required');
      const message = enrollmentConflictMessage(type);
      if (message) this.toasts.error(message, { durationMs: null });
      else this.finished.emit('uncertain');
      return;
    }
    this.finished.emit('uncertain');
  }
}
