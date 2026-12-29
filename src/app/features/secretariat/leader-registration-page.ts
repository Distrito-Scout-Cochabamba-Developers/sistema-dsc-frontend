import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthSessionService } from '@core/services/auth-session.service';
import { apiUrl } from '@core/utils/api-url.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SelectComponent } from '@shared/components/form-controls/select/select.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { CI_EXTENSIONS } from './ci-extensions';
import { LeaderFields, readLeaderFields } from './leader-fields';
import { EXTENSION_REQUIRED_TYPE, problemType } from './secretariat-enrollment-messages';

/** Resultado de la consulta de identidad, sin datos de otras personas. */
interface Participant {
  readonly personId: number;
  readonly firstName: string;
  readonly lastName: string;
  readonly registeredFirstName?: string;
  readonly registeredLastName?: string;
  readonly phone: string;
  readonly extension: string;
  readonly hasAccount: boolean;
  readonly roverParticipationCount: number;
}

/** Alta de dirigentes por Secretaría, independiente de la selección de una programación. */
@Component({
  selector: 'app-leader-registration-page',
  imports: [RouterLink, ButtonComponent, SelectComponent, TextFieldComponent, LeaderFields],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './leader-registration-page.html',
})
export class LeaderRegistrationPage {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthSessionService);
  protected readonly extensions = CI_EXTENSIONS;
  protected readonly ci = signal('');
  protected readonly extension = signal('');
  protected readonly needsExtension = signal(false);
  protected readonly person = signal<Participant | null>(null);
  protected readonly mode = signal<'promotion' | 'normal' | null>(null);
  protected readonly busy = signal(false);
  protected readonly message = signal('');
  protected readonly pendingId = signal<number | null>(null);
  protected readonly canRegister = signal(false);
  protected readonly completed = signal(false);

  constructor() {
    effect(() => {
      if (!this.auth.hasRole('DISTRICT_SECRETARY')) this.reset();
    });
  }

  /** Descarta los datos de la consulta anterior antes de identificar otra persona. */
  protected reset(): void {
    this.completed.set(false);
    this.person.set(null);
    this.canRegister.set(false);
    this.mode.set(null);
    this.message.set('');
    this.pendingId.set(null);
    this.ci.set('');
    this.extension.set('');
    this.needsExtension.set(false);
  }

  /** Busca por CI en el cuerpo de la petición y pide el complemento solo si hace falta. */
  protected search(event: Event): void {
    event.preventDefault();
    if (this.busy() || !this.auth.hasRole('DISTRICT_SECRETARY')) return;
    const ci = this.ci().trim();
    if (!/^[0-9]{4,10}$/.test(ci) || (this.needsExtension() && !this.extension())) {
      this.message.set(
        'Ingresa un Carnet de Identidad de 4 a 10 dígitos y el complemento solicitado.',
      );
      return;
    }
    this.busy.set(true);
    this.message.set('');
    this.http
      .post<Participant>(
        apiUrl('/api/v1/secretariat/participants/lookup'),
        { ci, extension: this.extension() || null },
        { cache: 'no-store' },
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (person) => {
          this.busy.set(false);
          this.person.set(person);
          if (person.hasAccount)
            this.message.set('Esta persona ya tiene una cuenta. Busca otro Carnet de Identidad.');
          else if (person.roverParticipationCount > 0) this.mode.set('promotion');
          else this.offerRegistration();
        },
        error: (error: unknown) => {
          this.busy.set(false);
          if (problemType(error) === 'urn:dsc:secretariat:participant-not-found')
            this.offerRegistration();
          else this.showError(error);
        },
      });
  }

  private offerRegistration(): void {
    this.mode.set(null);
    this.canRegister.set(true);
    this.message.set(
      'No hay participaciones como Rover sin cuenta. Puedes registrar a la persona como dirigente.',
    );
  }

  /** Envía el alta elegida una sola vez y elimina los datos personales al confirmarla. */
  protected submit(event: Event): void {
    event.preventDefault();
    const mode = this.mode();
    const person = this.person();
    if (
      !mode ||
      (mode === 'promotion' && !person) ||
      this.busy() ||
      !this.auth.hasRole('DISTRICT_SECRETARY')
    )
      return;
    const form = event.currentTarget as HTMLFormElement;
    if (!form.reportValidity()) return;
    const fields = readLeaderFields(form);
    if (!fields) {
      this.message.set('Completa nombres, apellidos, celular y correo.');
      return;
    }
    const path = mode === 'promotion' && person ? `${person.personId}/promotion` : 'leaders';
    const params: Record<string, number> = {};
    if (mode === 'normal' && person) params['personId'] = person.personId;
    this.busy.set(true);
    this.message.set('');
    this.http
      .post<{ invitation: string; invitationId: number }>(
        apiUrl(`/api/v1/secretariat/participants/${path}`),
        {
          ci: this.ci().trim(),
          extension: person?.extension || this.extension() || null,
          ...fields,
        },
        { params },
      )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.busy.set(false);
          this.reset();
          this.completed.set(true);
          const action = mode === 'promotion' ? 'Promoción confirmada.' : 'Dirigente registrado.';
          if (result.invitation === 'SENT')
            this.message.set(`${action} Se envió la invitación de cuenta.`);
          else {
            this.pendingId.set(result.invitationId);
            this.message.set(`${action} La invitación de cuenta quedó pendiente de envío.`);
          }
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.showError(error);
        },
      });
  }

  /** Resuelve conflictos de identidad y elegibilidad sin exponer los detalles del servidor. */
  private showError(error: unknown): void {
    const type = problemType(error);
    if (type === 'urn:dsc:secretariat:email-in-use') {
      this.message.set('Este correo ya pertenece a otra cuenta. Ingresa otro correo.');
    } else if (type === 'urn:dsc:secretariat:no-rover-participation') {
      this.offerRegistration();
    } else if (error instanceof HttpErrorResponse && error.status === 400) {
      this.message.set('Revisa los datos obligatorios.');
    } else {
      const ci = this.ci();
      this.reset();
      if (type === EXTENSION_REQUIRED_TYPE) {
        this.ci.set(ci);
        this.needsExtension.set(true);
        this.message.set('Selecciona el complemento del Carnet de Identidad y vuelve a buscar.');
      } else if (type === 'urn:dsc:secretariat:account-exists') {
        this.message.set('Esta persona ya tiene una cuenta.');
      } else if (error instanceof HttpErrorResponse && [401, 403].includes(error.status)) {
        this.message.set('El alta requiere una sesión activa de Secretaría Distrital.');
      } else {
        this.message.set(
          'Vuelve a buscar el Carnet de Identidad para comprobar el estado del alta.',
        );
      }
    }
  }
}
