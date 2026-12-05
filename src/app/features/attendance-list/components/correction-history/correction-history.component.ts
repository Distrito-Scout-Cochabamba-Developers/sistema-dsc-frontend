import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { ATTENDANCE_CORRECTION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  AuditTimelineComponent,
  type AuditTimelineEvent,
} from '@shared/components/ui-elements/audit-timeline/audit-timeline.component';

import { attendanceListErrorMessage } from '../../attendance-list.errors';
import type { AttendanceCorrectionDto } from '../../attendance-list.models';
import { AttendanceListService } from '../../services/attendance-list.service';

const presenceLabel = (present: boolean): string => (present ? 'Presente' : 'Ausente');

function toTimelineEvent(correction: AttendanceCorrectionDto): AuditTimelineEvent {
  return {
    id: correction.id,
    at: correction.correctedAt,
    actor: correction.correctedBy.fullName,
    action: correction.attendeeFullName,
    before: presenceLabel(correction.previousPresent),
    after: presenceLabel(correction.newPresent),
    reason: correction.reason,
  };
}

/**
 * Historial de correcciones de la lista de asistencia de una sesión: inscrito, autor, fecha,
 * valor anterior y nuevo (Presente/Ausente) y motivo, de la más reciente a la más antigua.
 *
 * @remarks
 * Autocontenido: carga las correcciones con {@link AttendanceListService.listCorrections} al
 * recibir `scheduleId` y muestra carga, vacío y error. Solo lo consulta la Secretaría Distrital
 * (`ATTENDANCE_CORRECTION_ROLES`); para otros usuarios no pide nada ni muestra nada.
 *
 * @example
 * <app-correction-history [scheduleId]="list.scheduleId" />
 */
@Component({
  selector: 'app-correction-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuditTimelineComponent, ButtonComponent],
  host: { class: 'block' },
  template: `
    @if (canView()) {
      @if (errorMessage(); as message) {
        <div
          data-testid="correction-history-error"
          role="alert"
          class="rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
        >
          <p>{{ message }}</p>
          <app-button
            data-testid="correction-history-retry"
            class="mt-3 inline-block"
            variant="outline"
            size="md"
            label="Reintentar"
            (clicked)="reload()"
          />
        </div>
      } @else {
        <app-audit-timeline
          [events]="events()"
          [loading]="corrections.isLoading()"
          label="Historial de correcciones"
          loadingLabel="Cargando historial de correcciones"
          emptyTitle="Sin correcciones"
          emptyDescription="La lista de esta sesión no fue corregida."
        />
      }
    }
  `,
})
export class CorrectionHistoryComponent {
  private readonly service = inject(AttendanceListService);
  private readonly auth = inject(AuthSessionService);

  /** Sesión (`TrainingModuleSchedule`) cuya lista se consulta. */
  readonly scheduleId = input.required<number>();

  protected readonly canView = computed(() =>
    this.auth.hasAnyRole(...ATTENDANCE_CORRECTION_ROLES),
  );

  protected readonly corrections = rxResource({
    params: () => (this.canView() ? this.scheduleId() : undefined),
    stream: ({ params }) => this.service.listCorrections(params),
  });

  protected readonly events = computed(() =>
    (this.corrections.hasValue() ? this.corrections.value() : []).map(toTimelineEvent),
  );

  protected readonly errorMessage = computed(() => {
    const error = this.corrections.error();
    return error
      ? attendanceListErrorMessage(error, 'No se pudo cargar el historial de correcciones.')
      : null;
  });

  /** Vuelve a pedir el historial; p. ej. después de guardar una corrección. */
  reload(): void {
    this.corrections.reload();
  }
}
