import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ATTENDANCE_REGISTRATION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';
import { StateCard } from '@shared/components/state-card';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { attendanceListErrorMessage } from './attendance-list.errors';
import type { AttendanceSessionDto } from './attendance-list.models';
import { ATTENDANCE_SESSIONS_PATH } from './attendance-list.presentation';
import { AttendanceListService } from './services/attendance-list.service';

/** Estado de una sesión respecto de su lista de asistencia. */
export type AttendanceSessionStatus = 'cancelled' | 'recorded' | 'pending' | 'upcoming' | 'closed';

type SettledStatus = Exclude<AttendanceSessionStatus, 'pending'>;

const SETTLED_LABELS: Record<SettledStatus, string> = {
  upcoming: 'Próxima',
  closed: 'Plazo cerrado',
  recorded: 'Anotada',
  cancelled: 'Cancelada',
};

const SETTLED_STATUSES = Object.keys(SETTLED_LABELS) as SettledStatus[];

interface SettledSession {
  readonly session: AttendanceSessionDto;
  readonly status: SettledStatus;
}

function byMostRecent(a: AttendanceSessionDto, b: AttendanceSessionDto): number {
  return (
    b.sessionDate.localeCompare(a.sessionDate) ||
    b.startTime.localeCompare(a.startTime) ||
    b.scheduleId - a.scheduleId
  );
}

/**
 * Estado de la lista de una sesión.
 *
 * @param session - Sesión de la API.
 */
export function attendanceSessionStatus(session: AttendanceSessionDto): AttendanceSessionStatus {
  if (session.cancelled) {
    return 'cancelled';
  }
  if (session.isRecorded) {
    return 'recorded';
  }
  if (session.canRecord) {
    return 'pending';
  }
  return session.recordingBlock === 'CLOSED' ? 'closed' : 'upcoming';
}

/**
 * Sesiones cuya lista de asistencia el usuario puede anotar o consultar: primero las que le quedan
 * por anotar y después el resto, siempre de la más reciente a la más antigua.
 *
 * @remarks
 * El Disertante no tiene rol: ve sus sesiones (`scope=mine`). La Secretaría Distrital y el
 * Coordinador de Adultos ven todas (`scope=all`).
 */
@Component({
  selector: 'app-attendance-sessions-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    RouterLink,
    DscDatePipe,
    EmptyStateComponent,
    SelectComponent,
    SkeletonComponent,
    StateCard,
  ],
  templateUrl: './attendance-sessions-page.html',
})
export class AttendanceSessionsPage implements OnInit {
  private readonly service = inject(AttendanceListService);
  private readonly auth = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);

  /** Sesiones cargadas; `null` hasta la primera respuesta. */
  protected readonly sessions = signal<readonly AttendanceSessionDto[] | null>(null);

  /** Mensaje del último error de carga. */
  protected readonly loadError = signal<string | null>(null);

  protected readonly sessionsPath = ATTENDANCE_SESSIONS_PATH;
  protected readonly statusLabels = SETTLED_LABELS;

  /** Estado elegido en el filtro; vacío muestra todos. */
  protected readonly statusFilter = signal('');

  private readonly sorted = computed(() => [...(this.sessions() ?? [])].sort(byMostRecent));

  protected readonly pending = computed(() =>
    this.sorted().filter((session) => attendanceSessionStatus(session) === 'pending'),
  );

  protected readonly settled = computed<readonly SettledSession[]>(() =>
    this.sorted().flatMap((session) => {
      const status = attendanceSessionStatus(session);
      return status === 'pending' ? [] : [{ session, status }];
    }),
  );

  protected readonly filterOptions = computed<SelectOption[]>(() =>
    SETTLED_STATUSES.filter((status) => this.settled().some((item) => item.status === status)).map(
      (status) => ({ value: status, label: SETTLED_LABELS[status] }),
    ),
  );

  protected readonly visibleSettled = computed(() => {
    const status = this.statusFilter();
    return status ? this.settled().filter((item) => item.status === status) : this.settled();
  });

  ngOnInit(): void {
    const scope = this.auth.hasAnyRole(...ATTENDANCE_REGISTRATION_ROLES) ? 'all' : 'mine';
    this.service
      .listSessions({ scope })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (sessions) => this.sessions.set(sessions),
        error: (error: unknown) =>
          this.loadError.set(attendanceListErrorMessage(error, 'No se pudieron cargar las sesiones.')),
      });
  }
}
