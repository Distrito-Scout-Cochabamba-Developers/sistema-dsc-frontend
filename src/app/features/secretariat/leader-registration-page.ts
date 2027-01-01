import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SelectComponent } from '@shared/components/form-controls/select/select.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { RoverProgrammings, type RoverProgramming } from '@shared/components/rover-programmings';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';

import { CI_EXTENSIONS } from './ci-extensions';
import { LeaderFields, readLeaderFields, type LeaderData } from './leader-fields';
import {
  EXTENSION_REQUIRED_MESSAGE,
  EXTENSION_REQUIRED_TYPE,
  RETRY_RESOLUTIONS,
  problemType,
} from './secretariat-enrollment-messages';
import {
  LeaderRegistrationService,
  type CiQuery,
  type RegisteredPerson,
} from './services/leader-registration.service';

/** Paso actual del alta, con los datos que solo existen en ese paso. */
type RegistrationStep =
  | { readonly kind: 'search' }
  | { readonly kind: 'account-exists' }
  | { readonly kind: 'not-rover'; readonly person: RegisteredPerson | null }
  | {
      readonly kind: 'promote';
      readonly person: RegisteredPerson;
      readonly programmings: readonly RoverProgramming[];
    }
  | { readonly kind: 'register'; readonly person: RegisteredPerson | null }
  | { readonly kind: 'done'; readonly promoted: boolean; readonly pendingId: number | null };

const SEARCH: RegistrationStep = { kind: 'search' };

/** Promoción de Rover y alta de dirigentes por Secretaría, sin elegir una programación. */
@Component({
  selector: 'app-leader-registration-page',
  imports: [
    ButtonComponent,
    CardComponent,
    DialogComponent,
    LeaderFields,
    RoverProgrammings,
    SelectComponent,
    TextFieldComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './leader-registration-page.html',
})
export class LeaderRegistrationPage {
  private readonly registration = inject(LeaderRegistrationService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthSessionService);

  protected readonly extensions = CI_EXTENSIONS;
  protected readonly ci = signal('');
  protected readonly extension = signal('');
  protected readonly needsExtension = signal(false);
  protected readonly step = signal<RegistrationStep>(SEARCH);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** Datos validados que esperan la confirmación en el diálogo. */
  protected readonly draft = signal<LeaderData | null>(null);

  /** Persona identificada en el paso actual, si ya estaba registrada. */
  protected readonly person = computed(() => {
    const step = this.step();
    return 'person' in step ? step.person : null;
  });

  constructor() {
    // El shell puede cerrar sesión sin desmontar la página: no deben quedar datos personales.
    effect(() => {
      if (!this.auth.hasRole('DISTRICT_SECRETARY')) this.reset();
    });
  }

  /** Descarta los datos de la consulta anterior antes de identificar a otra persona. */
  protected reset(): void {
    this.step.set(SEARCH);
    this.draft.set(null);
    this.error.set('');
    this.editCi('');
  }

  /** Un Carnet de Identidad distinto invalida el complemento elegido. */
  protected editCi(ci: string): void {
    this.ci.set(ci);
    this.extension.set('');
    this.needsExtension.set(false);
    this.error.set('');
  }

  /** Consulta la elegibilidad y pide el complemento solo si hace falta. */
  protected search(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    if (!/^[0-9]{4,10}$/.test(this.ci().trim()) || (this.needsExtension() && !this.extension())) {
      this.error.set(
        'Ingresa un Carnet de Identidad de 4 a 10 dígitos y el complemento solicitado.',
      );
      return;
    }
    this.start();
    this.registration
      .findCandidate(this.query())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ person, programmings }) => {
          this.busy.set(false);
          this.step.set({ kind: 'promote', person, programmings });
        },
        error: (error: unknown) => {
          if (problemType(error) === 'urn:dsc:secretariat:no-rover-participation') {
            this.loadIneligiblePerson();
            return;
          }
          this.busy.set(false);
          if (problemType(error) === 'urn:dsc:secretariat:participant-not-found')
            this.step.set({ kind: 'not-rover', person: null });
          else this.fail(error);
        },
      });
  }

  /** Abre el alta ordinaria que se ofrece a quien no participó como Rover sin cuenta. */
  protected startRegistration(): void {
    this.step.set({ kind: 'register', person: this.person() });
  }

  /** Valida el formulario y pide confirmación: el alta crea una cuenta y envía un correo. */
  protected review(event: Event): void {
    event.preventDefault();
    if (this.busy()) return;
    const form = event.currentTarget as HTMLFormElement;
    if (!form.reportValidity()) return;
    const leader = readLeaderFields(form);
    this.error.set(leader ? '' : 'Completa nombres, apellidos, celular y correo.');
    this.draft.set(leader);
  }

  /** Envía el alta confirmada una sola vez y descarta los datos personales al terminar. */
  protected confirm(): void {
    const step = this.step();
    const leader = this.draft();
    if (!leader || this.busy() || (step.kind !== 'promote' && step.kind !== 'register')) return;
    const promoted = step.kind === 'promote';
    const request = promoted
      ? this.registration.promote(step.person.personId, this.query(), leader)
      : this.registration.register(step.person?.personId ?? null, this.query(), leader);
    this.start();
    request
      .pipe(
        finalize(() => this.draft.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ invitation, invitationId }) => {
          this.busy.set(false);
          this.reset();
          const sent = invitation === 'SENT';
          this.step.set({ kind: 'done', promoted, pendingId: sent ? null : invitationId });
          const action = promoted ? 'Promoción confirmada.' : 'Dirigente registrado.';
          if (sent) this.toasts.success(`${action} Se envió la invitación de cuenta.`);
          else this.toasts.info(`${action} La invitación de cuenta quedó pendiente de envío.`);
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.fail(error);
        },
      });
  }

  /** Reintenta el correo pendiente sin salir de la pantalla ni repetir el alta. */
  protected retryInvitation(invitationId: number): void {
    if (this.busy()) return;
    this.start();
    this.registration
      .retryInvitation(invitationId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busy.set(false);
          this.closePendingInvitation();
          this.toasts.success('Se envió la invitación de cuenta.');
        },
        error: (error: unknown) => {
          this.busy.set(false);
          const resolution = RETRY_RESOLUTIONS.get(problemType(error));
          if (resolution) {
            this.closePendingInvitation();
            this.toasts.info(resolution);
          } else this.toasts.error('No se pudo enviar la invitación. Sigue pendiente.');
        },
      });
  }

  private start(): void {
    this.busy.set(true);
    this.error.set('');
  }

  private query(): CiQuery {
    return {
      ci: this.ci().trim(),
      extension: this.person()?.extension || this.extension() || null,
    };
  }

  /** La persona existe pero no puede promoverse: se recuperan sus datos para el alta ordinaria. */
  private loadIneligiblePerson(): void {
    this.registration
      .findPerson(this.query())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (person) => {
          this.busy.set(false);
          this.step.set({ kind: 'not-rover', person });
        },
        error: (error: unknown) => {
          this.busy.set(false);
          this.fail(error);
        },
      });
  }

  private closePendingInvitation(): void {
    this.step.update((step) => (step.kind === 'done' ? { ...step, pendingId: null } : step));
  }

  /** Conserva el formulario si el dato es corregible; en otro caso vuelve a la búsqueda. */
  private fail(error: unknown): void {
    const type = problemType(error);
    const status = error instanceof HttpErrorResponse ? error.status : 0;
    if (type === 'urn:dsc:secretariat:email-in-use') {
      this.error.set('Este correo ya pertenece a otra cuenta. Ingresa otro correo.');
      return;
    }
    if (status === 400) {
      this.error.set('Revisa los datos ingresados.');
      return;
    }
    const ci = this.ci();
    this.reset();
    if (type === 'urn:dsc:secretariat:account-exists') {
      this.ci.set(ci);
      this.step.set({ kind: 'account-exists' });
    } else if (type === EXTENSION_REQUIRED_TYPE) {
      this.ci.set(ci);
      this.needsExtension.set(true);
      this.error.set(EXTENSION_REQUIRED_MESSAGE);
    } else if (status === 401 || status === 403) {
      this.error.set('El alta requiere una sesión activa de Secretaría Distrital.');
    } else {
      this.ci.set(ci);
      this.error.set('No se pudo comprobar el resultado. Vuelve a buscar el Carnet de Identidad.');
    }
  }
}
