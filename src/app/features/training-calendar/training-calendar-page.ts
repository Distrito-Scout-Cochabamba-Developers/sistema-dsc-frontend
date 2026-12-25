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
import { HttpErrorResponse } from '@angular/common/http';

import { TRAINING_CATALOG_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CancelEnrollmentDialog } from '@shared/components/overlays/cancel-enrollment-dialog/cancel-enrollment-dialog';
import { StateCard } from '@shared/components/state-card';
import { boliviaToday } from '@shared/utils/bolivia-today';
import { formatDateTime } from '@shared/utils/format-date';
import { sessionWhen } from '@shared/utils/session-when';

import { isoDateTimeToLocalDate, shiftMonth } from './calendar-month.utils';
import { canEnroll, sessionsOnDay } from './calendar-session.utils';
import { TrainingCalendarEnrollDialog } from './components/training-calendar-enroll-dialog';
import { TrainingCalendarMonth } from './components/training-calendar-month';
import { TrainingCalendarSessionCard } from './components/training-calendar-session-card';
import { TrainingCalendarService } from './services/training-calendar';
import type {
  CalendarSessionApiDto,
  CalendarViewMode,
} from './training-calendar.models';

@Component({
  selector: 'app-training-calendar-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CancelEnrollmentDialog,
    RouterLink,
    StateCard,
    TrainingCalendarEnrollDialog,
    TrainingCalendarMonth,
    TrainingCalendarSessionCard,
  ],
  templateUrl: './training-calendar-page.html',
})
export class TrainingCalendarPage {
  private readonly calendar = inject(TrainingCalendarService);
  private readonly auth = inject(AuthSessionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toasts = inject(NotificationToastService);
  private readonly injector = inject(Injector);

  private readonly listHeading = viewChild<ElementRef<HTMLElement>>('listHeading');
  private readonly sessionItems = viewChildren<ElementRef<HTMLElement>>('sessionItem');

  private readonly now = new Date();

  protected readonly sessions = signal<readonly CalendarSessionApiDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly retryable = signal(false);
  /** En pantallas pequeñas arranca en lista: la primera programación queda a la vista sin recorrer el mes. */
  protected readonly viewMode = signal<CalendarViewMode>(defaultViewMode());
  protected readonly year = signal(this.now.getFullYear());
  protected readonly monthIndex = signal(this.now.getMonth());
  protected readonly selectedIsoDate = signal<string | null>(null);
  protected readonly pending = signal<CalendarSessionApiDto | null>(null);
  protected readonly enrollError = signal('');
  protected readonly submitting = signal(false);

  /** Programación cuya inscripción se pide cancelar; abre su diálogo. */
  protected readonly cancelling = signal<CalendarSessionApiDto | null>(null);
  protected readonly cancelBusy = signal(false);
  protected readonly cancellingDates = computed(() => {
    const session = this.cancelling();
    return session ? sessionWhen(session) : [];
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
    this.load();
  }

  /** Recarga tras un error transitorio. */
  protected retry(): void {
    this.load();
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
    if (!canEnroll(session)) {
      return;
    }
    this.enrollError.set('');
    this.pending.set(session);
  }

  /** Cierra el modal de confirmación. */
  protected closeEnroll(): void {
    this.pending.set(null);
    this.enrollError.set('');
    this.submitting.set(false);
  }

  /** Lleva al login conservando `/calendario` como retorno. */
  protected goLogin(): void {
    void this.router.navigate(['/auth/login'], {
      queryParams: { returnUrl: '/calendario' },
    });
  }

  /**
   * Confirma la inscripción y parchea la tarjeta con Signals.
   * Un 409 marca la sesión como cupo lleno.
   */
  protected confirmEnroll(): void {
    const session = this.pending();
    if (!session) {
      return;
    }

    this.submitting.set(true);
    this.enrollError.set('');
    this.calendar
      .enroll(session.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.replaceSession(result.session);
          this.submitting.set(false);
          this.pending.set(null);
          this.recoverFocus(session.id);
          this.toasts.success(
            `Inscripción confirmada: ${result.session.moduleName} · ${formatDateTime(result.session.startsAt, 'long')}`,
          );
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          if (err instanceof HttpErrorResponse && err.status === 409) {
            const detail = problemDetailMessage(
              err,
              'El cupo de esta sesión se agotó. Elige otra fecha.',
            );
            if (!/inscrit/i.test(detail)) {
              this.markFull(session.id);
            }
            this.enrollError.set(detail);
            return;
          }
          this.enrollError.set(
            problemDetailMessage(err, 'No se pudo completar la inscripción. Intenta de nuevo.'),
          );
        },
      });
  }

  /**
   * Cancela la inscripción propia y actualiza la tarjeta.
   * Un 404 o 409 indica que la tarjeta estaba desactualizada: se recarga la lista.
   */
  protected confirmCancel(): void {
    const session = this.cancelling();
    if (!session || this.cancelBusy()) {
      return;
    }

    this.cancelBusy.set(true);
    this.calendar
      .cancelEnrollment(session.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.replaceSession(updated);
          this.closeCancel(session.id);
          this.toasts.success(`Inscripción cancelada: ${updated.moduleName}`);
        },
        error: (err: unknown) => {
          this.closeCancel(session.id);
          this.toasts.error(
            problemDetailMessage(err, 'No se pudo cancelar la inscripción. Intenta de nuevo.'),
          );
          if (err instanceof HttpErrorResponse && (err.status === 404 || err.status === 409)) {
            this.refresh(session.id);
          }
        },
      });
  }

  private closeCancel(sessionId: number): void {
    this.cancelBusy.set(false);
    this.cancelling.set(null);
    this.recoverFocus(sessionId);
  }

  /** Actualiza la lista sin ocultarla; si falla, se conserva la que está a la vista. */
  private refresh(sessionId: number): void {
    this.calendar
      .listSessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.sessions.set(items);
          this.recoverFocus(sessionId);
        },
        error: () => undefined,
      });
  }

  /** Si el botón enfocado desapareció, lleva el foco a su programación o, si ya no está, al título de la lista. */
  private recoverFocus(sessionId: number): void {
    afterNextRender(
      () => {
        const active = document.activeElement;
        if (active && active !== document.body && !active.closest('dialog:not([open])')) {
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

  /**
   * Pide el listado de programaciones.
   */
  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.retryable.set(false);
    this.calendar
      .listSessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.sessions.set(items);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.error.set(
            problemDetailMessage(
              err,
              'No se pudo cargar el calendario. Intenta de nuevo.',
            ),
          );
          this.retryable.set(isRetryableHttpError(err));
        },
      });
  }

  /**
   * Sustituye una sesión en el array.
   *
   * @param updated - DTO devuelto por la API.
   */
  private replaceSession(updated: CalendarSessionApiDto): void {
    this.sessions.update((items) =>
      items.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  /**
   * Marca cupo lleno tras un 409 concurrente.
   *
   * @param sessionId - Programación agotada.
   */
  private markFull(sessionId: number): void {
    this.sessions.update((items) =>
      items.map((item) => {
        if (item.id !== sessionId) {
          return item;
        }
        return {
          ...item,
          status: 'FULL',
          remainingSeats: item.remainingSeats === null ? 0 : 0,
        };
      }),
    );
    const pending = this.pending();
    if (pending?.id === sessionId) {
      this.pending.set({
        ...pending,
        status: 'FULL',
        remainingSeats: 0,
      });
    }
  }
}

/** Vista inicial: lista bajo el breakpoint `md` de Tailwind (48rem); mes en escritorio. */
function defaultViewMode(): CalendarViewMode {
  const media = globalThis.matchMedia?.('(max-width: 47.99rem)');
  return media?.matches ? 'list' : 'month';
}
