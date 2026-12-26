import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { ATTENDANCE_REGISTRATION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { StateCard } from '@shared/components/state-card';
import {
  BadgeComponent,
  type BadgeColor,
} from '@shared/components/ui-elements/badge/badge.component';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { attendanceListErrorMessage } from './attendance-list.errors';
import type { AttendanceSessionDto } from './attendance-list.models';
import { ATTENDANCE_SESSIONS_PATH } from './attendance-list.presentation';
import { AttendanceListService } from './services/attendance-list.service';

/** Estado de una sesión respecto de su lista de asistencia. */
export type AttendanceSessionStatus = 'cancelled' | 'recorded' | 'pending' | 'upcoming' | 'closed';

const STATUS_BADGES: Record<AttendanceSessionStatus, { label: string; color: BadgeColor }> = {
  pending: { label: 'Por anotar', color: 'warning' },
  recorded: { label: 'Anotada', color: 'success' },
  cancelled: { label: 'Cancelada', color: 'danger' },
  upcoming: { label: 'Próxima', color: 'default' },
  closed: { label: 'Plazo cerrado', color: 'default' },
};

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
 * Sesiones cuya lista de asistencia el usuario puede anotar o consultar.
 *
 * @remarks
 * El Disertante no tiene rol: ve sus sesiones (`scope=mine`). La Secretaría Distrital y el
 * Coordinador de Adultos ven todas (`scope=all`).
 */
@Component({
  selector: 'app-attendance-sessions-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    BadgeComponent,
    DscDatePipe,
    EmptyStateComponent,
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
  protected readonly statusOf = attendanceSessionStatus;
  protected readonly badges = STATUS_BADGES;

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
