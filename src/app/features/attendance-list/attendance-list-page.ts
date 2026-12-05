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
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  AttendanceChecklistComponent,
  type AttendanceChecklistAttendee,
} from '@shared/components/form-controls/attendance-checklist/attendance-checklist.component';
import { StateCard } from '@shared/components/state-card';

import { AttendanceAlreadyRecordedError, attendanceListErrorMessage } from './attendance-list.errors';
import type { AttendanceListDto } from './attendance-list.models';
import {
  ATTENDANCE_SESSIONS_PATH,
  formatBoliviaInstant,
  formatSessionDate,
  toAttendanceEntries,
  toChecklistAttendees,
} from './attendance-list.presentation';
import { AttendanceListService } from './services/attendance-list.service';

/**
 * Qué se puede hacer con la lista cargada:
 * - `record`: anotarla (aún no anotada y el usuario puede).
 * - `readonly`: ya anotada; se muestra sin controles.
 * - `unavailable`: sin anotar y no anotable (cancelada o antes de su fecha).
 */
export type AttendanceListMode = 'record' | 'readonly' | 'unavailable';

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
    RouterLink,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    AttendanceChecklistComponent,
    StateCard,
  ],
  templateUrl: './attendance-list-page.html',
})
export class AttendanceListPage implements OnInit {
  private readonly service = inject(AttendanceListService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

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

  /** Inscritos listos para la checklist. */
  protected readonly attendees = computed(() => toChecklistAttendees(this.list()?.attendees ?? []));

  /** Asistencia marcada en pantalla, reiniciada con cada lista recibida. */
  protected readonly draft = linkedSignal<AttendanceChecklistAttendee[]>(() => this.attendees());

  protected readonly sessionsPath = ATTENDANCE_SESSIONS_PATH;
  protected readonly formatSessionDate = formatSessionDate;
  protected readonly formatBoliviaInstant = formatBoliviaInstant;

  ngOnInit(): void {
    this.reload();
  }

  /** Vuelve a pedir la lista de la sesión. */
  reload(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.service
      .getList(Number(this.scheduleId()))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (list) => {
          this.setList(list);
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
          this.toasts.error(
            attendanceListErrorMessage(error, 'No se pudo guardar la lista de asistencia.'),
          );
          if (error instanceof AttendanceAlreadyRecordedError) {
            this.reload();
          }
        },
      });
  }
}
