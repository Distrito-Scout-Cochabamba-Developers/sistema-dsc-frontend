/**
 * Calendario público de programaciones: vista mensual, lista de próximos
 * e inscripción digital del dirigente autenticado.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { TRAINING_CATALOG_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import {
  type EnrollmentAction,
  type EnrollmentOutcome,
  OwnEnrollmentService,
} from '@core/services/own-enrollment.service';
import { type EnrollmentListRead, enrollmentList } from '@core/utils/enrollment-list';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { OutdatedNotice } from '@shared/components/feedback/outdated-notice/outdated-notice';
import { ModuleDetailCard } from '@shared/components/module-card/module-detail-card';
import { canCancelEnrollment } from '@shared/components/module-card/module-programming';
import { CancelEnrollmentDialog } from '@shared/components/overlays/cancel-enrollment-dialog/cancel-enrollment-dialog';
import { StateCard } from '@shared/components/state-card';
import { boliviaToday } from '@shared/utils/bolivia-today';
import { formatDateTime } from '@shared/utils/format-date';
import { sessionWhen } from '@shared/utils/session-when';

import { isoDateTimeToLocalDate, shiftMonth } from './calendar-month.utils';
import { canEnroll, sessionsOnDay } from './calendar-session.utils';
import { TrainingCalendarEnrollDialog } from './components/training-calendar-enroll-dialog';
import { TrainingCalendarMonth } from './components/training-calendar-month';
import { TrainingCalendarService } from './services/training-calendar';
import type {
  CalendarSessionApiDto,
  CalendarViewMode,
} from './training-calendar.models';

/** Diálogo abierto. Guarda solo el id: los datos salen siempre de la última lectura. */
interface OpenDialog {
  readonly action: EnrollmentAction;
  readonly sessionId: number;
  /** Por qué no se completó el último intento. */
  readonly reason: string;
}

const NO_LONGER_ALLOWED: Readonly<Record<EnrollmentAction, string>> = {
  enroll: 'La programación cambió y ya no admite tu inscripción.',
  cancel: 'La programación cambió y ya no puedes cancelar tu inscripción.',
};

@Component({
  selector: 'app-training-calendar-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CancelEnrollmentDialog,
    ModuleDetailCard,
    OutdatedNotice,
    RouterLink,
    StateCard,
    TrainingCalendarEnrollDialog,
    TrainingCalendarMonth,
  ],
  templateUrl: './training-calendar-page.html',
})
export class TrainingCalendarPage {
  private readonly calendar = inject(TrainingCalendarService);
  private readonly enrollment = inject(OwnEnrollmentService);
  private readonly auth = inject(AuthSessionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toasts = inject(NotificationToastService);
  private readonly injector = inject(Injector);

  private readonly listHeading = viewChild<ElementRef<HTMLElement>>('listHeading');
  private readonly enrollDialog = viewChild(TrainingCalendarEnrollDialog);
  private readonly sessionItems = viewChildren<ElementRef<HTMLElement>>('sessionItem');

  private readonly now = new Date();

  protected readonly list = enrollmentList<CalendarSessionApiDto>({
    read: () => this.calendar.listSessions(),
    onRead: (read) => this.onRead(read),
  });
  private readonly sessions = computed(() => this.list.sessions() ?? []);
  protected readonly errorMessage = computed(() =>
    problemDetailMessage(
      this.list.error(),
      'No se pudo cargar el calendario. Intenta de nuevo.',
    ),
  );
  protected readonly retryable = computed(() => isRetryableHttpError(this.list.error()));

  /** En pantallas pequeñas arranca en lista: la primera programación queda a la vista sin recorrer el mes. */
  protected readonly viewMode = signal<CalendarViewMode>(defaultViewMode());
  protected readonly year = signal(this.now.getFullYear());
  protected readonly monthIndex = signal(this.now.getMonth());
  protected readonly selectedIsoDate = signal<string | null>(null);

  protected readonly dialog = signal<OpenDialog | null>(null);

  /** Programación del diálogo abierto. */
  private readonly selected = computed(() => {
    const id = this.dialog()?.sessionId;
    return this.sessions().find((session) => session.id === id) ?? null;
  });

  protected readonly enrolling = computed(() =>
    this.dialog()?.action === 'enroll' ? this.selected() : null,
  );
  protected readonly cancelling = computed(() =>
    this.dialog()?.action === 'cancel' ? this.selected() : null,
  );
  protected readonly cancellingDates = computed(() => {
    const session = this.cancelling();
    return session ? sessionWhen(session) : [];
  });

  /** La programación del diálogo tiene una escritura en curso. */
  protected readonly saving = computed(() => {
    const session = this.selected();
    return session !== null && this.enrollment.pending().has(session.id);
  });

  /** Un conflicto dejó la programación del diálogo sin verificar. */
  protected readonly unverified = computed(() => {
    const session = this.selected();
    return session !== null && this.list.unverified().has(session.id);
  });

  protected readonly isAuthenticated = this.auth.isAuthenticated;
  protected readonly canOpenSessions = computed(() =>
    TRAINING_CATALOG_ROLES.some((role) => this.auth.hasRole(role)),
  );

  /** Programaciones que terminan hoy o después, también las ya empezadas (incluye canceladas para mantener coherencia con el mes). */
  protected readonly visibleSessions = computed(() => {
    const today = boliviaToday();
    return this.sessions()
      .filter((session) => isoDateTimeToLocalDate(session.endsAt) >= today)
      .slice()
      .sort((left, right) => left.startsAt.localeCompare(right.startsAt));
  });

  protected readonly upcoming = computed(() => {
    const selected = this.selectedIsoDate();
    const list = this.visibleSessions();
    return selected ? sessionsOnDay(list, selected) : list;
  });

  constructor() {
    this.enrollment
      .outcomes<CalendarSessionApiDto>()
      .pipe(takeUntilDestroyed())
      .subscribe((outcome) => this.onOutcome(outcome));
  }

  /**
   * Alterna mes / lista.
   *
   * @param mode - Presentación.
   */
  protected setView(mode: CalendarViewMode): void {
    this.viewMode.set(mode);
  }

  /**
   * Avanza o retrocede el mes visible.
   *
   * @param delta - `-1` o `1`.
   */
  protected onMonthChange(delta: number): void {
    const next = shiftMonth(this.year(), this.monthIndex(), delta);
    this.year.set(next.year);
    this.monthIndex.set(next.monthIndex);
  }

  /** Vuelve al mes actual y limpia el filtro de día. */
  protected goToday(): void {
    const today = new Date();
    this.year.set(today.getFullYear());
    this.monthIndex.set(today.getMonth());
    this.selectedIsoDate.set(null);
  }

  /**
   * Filtra la lista al día pulsado; un segundo click lo quita.
   *
   * @param isoDate - `YYYY-MM-DD`.
   */
  protected onDaySelected(isoDate: string): void {
    this.selectedIsoDate.update((current) => (current === isoDate ? null : isoDate));
  }

  /** Quita el filtro de un día concreto. */
  protected clearDayFilter(): void {
    this.selectedIsoDate.set(null);
  }

  /**
   * Abre el modal si la sesión admite inscripción.
   *
   * @param session - Programación elegida.
   */
  protected openEnroll(session: CalendarSessionApiDto): void {
    if (canEnroll(session)) {
      this.dialog.set({ action: 'enroll', sessionId: session.id, reason: '' });
    }
  }

  /**
   * Pide confirmar la cancelación de la inscripción propia.
   *
   * @param session - Programación elegida.
   */
  protected openCancel(session: CalendarSessionApiDto): void {
    this.dialog.set({ action: 'cancel', sessionId: session.id, reason: '' });
  }

  /** Cierra el diálogo abierto; una escritura ya pedida continúa. */
  protected closeDialog(): void {
    this.dialog.set(null);
  }

  /** Lleva al login conservando `/calendario` como retorno. */
  protected goLogin(): void {
    void this.router.navigate(['/auth/login'], {
      queryParams: { returnUrl: '/calendario' },
    });
  }

  /** Confirma la inscripción con los datos vigentes. */
  protected confirmEnroll(): void {
    const session = this.enrolling();
    if (!session || this.list.blocked().has(session.id)) {
      return;
    }
    this.setReason('');

    // Sin `takeUntilDestroyed`: el resultado se comunica aunque se salga del calendario.
    this.enrollment.enroll<CalendarSessionApiDto>(session.id).subscribe((outcome) => {
      if (outcome.result === 'confirmed') {
        const { moduleName, startsAt } = outcome.session;
        this.toasts.success(
          `Inscripción confirmada: ${moduleName} · ${formatDateTime(startsAt, 'long')}`,
        );
      } else if (this.destroyRef.destroyed || this.enrolling()?.id !== session.id) {
        this.toasts.error(this.reasonOf(outcome));
      } else if (outcome.result === 'failed') {
        this.closeIfNotAllowed();
      }
    });
  }

  /** Cancela la inscripción propia. */
  protected confirmCancel(): void {
    const session = this.cancelling();
    if (!session || this.list.blocked().has(session.id)) {
      return;
    }

    // Sin `takeUntilDestroyed`, igual que al inscribirse.
    this.enrollment.cancel<CalendarSessionApiDto>(session.id).subscribe((outcome) => {
      if (outcome.result === 'confirmed') {
        this.toasts.success(`Inscripción cancelada: ${outcome.session.moduleName}`);
      } else {
        this.toasts.error(this.reasonOf(outcome));
      }
    });
  }

  /** Adapta el diálogo a un resultado, aunque lo haya pedido una visita anterior a la página. */
  private onOutcome(outcome: EnrollmentOutcome<CalendarSessionApiDto>): void {
    if (this.dialog()?.sessionId !== outcome.sessionId) {
      return;
    }
    if (outcome.result === 'confirmed' || outcome.action === 'cancel') {
      this.closeDialog();
      this.recoverFocus(outcome.sessionId);
      return;
    }
    this.setReason(this.reasonOf(outcome));
    afterNextRender(() => this.enrollDialog()?.focusReason(), { injector: this.injector });
  }

  private onRead({ recovering, sessionId }: EnrollmentListRead): void {
    this.closeIfNotAllowed();
    if (recovering) {
      this.recoverFocus(sessionId);
    }
  }

  /** Cierra el diálogo si los datos vigentes ya no admiten su acción, y comunica el motivo fuera. */
  private closeIfNotAllowed(): void {
    const dialog = this.dialog();
    if (!dialog || this.enrollment.pending().has(dialog.sessionId)) {
      return;
    }
    const session = this.selected();
    const allowed = dialog.action === 'enroll' ? canEnroll : canCancelEnrollment;
    if (session && allowed(session)) {
      return;
    }
    this.closeDialog();
    this.toasts.error(dialog.reason || NO_LONGER_ALLOWED[dialog.action]);
    this.recoverFocus(dialog.sessionId);
  }

  private setReason(reason: string): void {
    this.dialog.update((dialog) => dialog && { ...dialog, reason });
  }

  private reasonOf({
    action,
    result,
    error,
  }: Exclude<EnrollmentOutcome<unknown>, { readonly result: 'confirmed' }>): string {
    const what = action === 'enroll' ? 'completar' : 'cancelar';
    return problemDetailMessage(
      error,
      result === 'conflict'
        ? `La programación cambió y no se pudo ${what} la inscripción.`
        : `No se pudo ${what} la inscripción. Intenta de nuevo.`,
    );
  }

  /** Si el botón enfocado desapareció, lleva el foco a su programación o, si ya no está, al título de la lista. */
  private recoverFocus(sessionId: number | null): void {
    afterNextRender(
      () => {
        const active = document.activeElement;
        if (
          active &&
          active !== document.body &&
          !active.closest('dialog:not([open])') &&
          !active.matches(':disabled')
        ) {
          return;
        }
        if (this.dialog()) {
          this.enrollDialog()?.focusReason();
          return;
        }
        const item = this.sessionItems().find(
          ({ nativeElement }) => nativeElement.dataset['sessionId'] === String(sessionId),
        );
        (item ?? this.listHeading())?.nativeElement.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}

/** Vista inicial: lista bajo el breakpoint `md` de Tailwind (48rem); mes en escritorio. */
function defaultViewMode(): CalendarViewMode {
  const media = globalThis.matchMedia?.('(max-width: 47.99rem)');
  return media?.matches ? 'list' : 'month';
}
