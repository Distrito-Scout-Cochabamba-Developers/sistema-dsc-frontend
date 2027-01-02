import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ATTENDANCE_CORRECTION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  AttendanceChecklistComponent,
  type AttendanceChecklistAttendee,
} from '@shared/components/form-controls/attendance-checklist/attendance-checklist.component';
import { StateCard } from '@shared/components/state-card';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
import { DscDatePipe, DscDateTimePipe } from '@shared/pipes/dsc-date.pipe';

import {
  AttendanceAlreadyRecordedError,
  AttendanceRecordingClosedError,
  InvalidAttendanceEntriesError,
  SessionCancelledError,
  SessionNotStartedError,
  attendanceListErrorMessage,
} from './attendance-list.errors';
import type { AttendanceListDto, AttendanceRecordingBlock } from './attendance-list.models';
import { CorrectionHistoryComponent } from './components/correction-history/correction-history.component';
import {
  ATTENDANCE_SESSIONS_PATH,
  ATTENDEE_TYPE_LABELS,
  toAttendanceEntries,
  toChecklistAttendees,
  withMarkedAttendance,
} from './attendance-list.presentation';
import { AttendanceListService } from './services/attendance-list.service';

/**
 * Qué se puede hacer con la lista cargada:
 * - `record`: anotarla (aún no anotada y el usuario puede).
 * - `readonly`: ya anotada; se muestra sin controles.
 * - `unavailable`: sin anotar y no anotable (ver `AttendanceRecordingBlock`).
 */
export type AttendanceListMode = 'record' | 'readonly' | 'unavailable';

const UNAVAILABLE_REASONS: Record<AttendanceRecordingBlock, string> = {
  CANCELLED: 'cancelled',
  NOT_STARTED: 'not-started',
  CLOSED: 'closed',
};

/**
 * Pantalla de la lista de asistencia de una sesión, pensada para celular: el Disertante, la
 * Secretaría Distrital o el Coordinador de Adultos marcan a los inscritos y la guardan una vez.
 *
 * @remarks
 * El modo se deriva de la lista (`mode`); una lista ya anotada queda en solo lectura. La respuesta
 * del guardado reemplaza la lista con `setList`, punto de entrada también para otros flujos que
 * devuelven la lista actualizada (p. ej. la corrección de la Secretaría).
 */
@Component({
  selector: 'app-attendance-list-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ErrorNotice,
    RouterLink,
    ButtonComponent,
    SkeletonComponent,
    AttendanceChecklistComponent,
    StateCard,
    CorrectionHistoryComponent,
    DscDatePipe,
    DscDateTimePipe,
    ReasonDialogComponent,
  ],
  templateUrl: './attendance-list-page.html',
})
export class AttendanceListPage implements OnInit {
  private readonly service = inject(AttendanceListService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthSessionService);
  private readonly history = viewChild(CorrectionHistoryComponent);

  /** Identificador de la sesión, desde el parámetro de ruta `:scheduleId`. */
  readonly scheduleId = input.required<string>();

  /** Lista cargada; `null` hasta la primera respuesta. */
  protected readonly list = signal<AttendanceListDto | null>(null);

  /** Hay una carga de la lista en curso. */
  protected readonly loading = signal(false);

  /** Mensaje del último error de carga. */
  protected readonly loadError = signal<string | null>(null);

  /** Hay un guardado en curso. */
  protected readonly saving = signal(false);
  protected readonly correcting = signal(false);
  protected readonly confirmationOpen = signal(false);
  protected readonly correctionError = signal('');

  /** Modo de la pantalla según la lista cargada. */
  protected readonly mode = computed<AttendanceListMode | null>(() => {
    const list = this.list();
    if (!list) {
      return null;
    }
    if (list.isRecorded) {
      return 'readonly';
    }
    return list.canRecord ? 'record' : 'unavailable';
  });

  /** Motivo por el que la lista no se puede anotar, como valor estable para el template. */
  protected readonly unavailableReason = computed(() => {
    const block = this.list()?.recordingBlock;
    return block ? UNAVAILABLE_REASONS[block] : null;
  });

  /** La Secretaría Distrital puede pasar la lista anotada al modo corrección. */
  protected readonly canStartCorrection = computed(
    () =>
      this.mode() === 'readonly' &&
      this.list()?.canCorrect === true &&
      this.auth.hasAnyRole(...ATTENDANCE_CORRECTION_ROLES),
  );

  /** Inscritos listos para la checklist. */
  protected readonly attendees = computed(() => toChecklistAttendees(this.list()?.attendees ?? []));

  /** Asistencia marcada en pantalla, reiniciada con cada lista recibida. */
  protected readonly draft = linkedSignal<AttendanceChecklistAttendee[]>(() => this.attendees());
  protected readonly changes = computed(() => {
    const original = new Map(this.attendees().map((attendee) => [attendee.id, attendee.present]));
    return toAttendanceEntries(this.draft()).filter((entry) => original.get(entry.enrollmentId) !== entry.present);
  });

  protected readonly attendeeTypeLabels = ATTENDEE_TYPE_LABELS;

  protected readonly sessionsPath = ATTENDANCE_SESSIONS_PATH;

  ngOnInit(): void {
    this.reload();
  }

  /**
   * Vuelve a pedir la lista de la sesión.
   *
   * @param keepMarked - Conserva lo marcado en pantalla si la lista sigue sin anotar.
   */
  reload(keepMarked = false): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.service
      .getList(Number(this.scheduleId()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.setList(
            keepMarked && !list.isRecorded ? withMarkedAttendance(list, this.draft()) : list,
          );
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loadError.set(
            attendanceListErrorMessage(error, 'No se pudo cargar la lista de asistencia.'),
          );
          this.loading.set(false);
        },
      });
  }

  /**
   * Reemplaza la lista mostrada (y reinicia lo marcado en pantalla).
   *
   * @param list - Lista devuelta por la API.
   */
  setList(list: AttendanceListDto): void {
    this.list.set(list);
  }

  protected cancelCorrection(): void {
    this.correcting.set(false);
    const list = this.list();
    if (list) this.setList({ ...list });
  }

  protected closeConfirmation(): void {
    this.confirmationOpen.set(false);
    this.correctionError.set('');
  }

  protected confirmCorrection(reason: string): void {
    if (this.saving() || !this.canStartCorrection() || !this.correcting() || !this.changes().length) return;
    this.saving.set(true);
    this.correctionError.set('');
    this.service.correctList(Number(this.scheduleId()), { entries: this.changes(), reason: reason || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.saving.set(false);
          this.confirmationOpen.set(false);
          this.correcting.set(false);
          this.setList(list);
          this.history()?.reload();
          this.toasts.success('Lista de asistencia corregida.');
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.correctionError.set(
            attendanceListErrorMessage(error, 'No se pudo corregir la lista de asistencia.'),
          );
        },
      });
  }

  /** Anota la lista con todos los inscritos, presentes y ausentes. */
  protected save(): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.service
      .recordList(Number(this.scheduleId()), { entries: toAttendanceEntries(this.draft()) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.saving.set(false);
          this.setList(list);
          this.toasts.success('Lista de asistencia guardada.');
        },
        error: (error: unknown) => {
          this.saving.set(false);
          if (error instanceof InvalidAttendanceEntriesError) {
            this.toasts.error(
              'Los inscritos de la sesión cambiaron. Revisa la lista actualizada y vuelve a guardarla.',
            );
            this.reload(true);
            return;
          }
          this.toasts.error(
            attendanceListErrorMessage(error, 'No se pudo guardar la lista de asistencia.'),
          );
          if (
            error instanceof AttendanceAlreadyRecordedError ||
            error instanceof AttendanceRecordingClosedError ||
            error instanceof SessionCancelledError ||
            error instanceof SessionNotStartedError
          ) {
            this.reload();
          }
        },
      });
  }
}
