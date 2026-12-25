/**
 * Tabla presentational del catálogo de módulos admin (listado + acciones + programaciones).
 */
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLock, lucidePencil, lucideTrash2 } from '@ng-icons/lucide';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import {
  FilterBar,
  type FilterDefinition,
  type FilterValues,
} from '@shared/components/form-controls/filter-bar/filter-bar';
import {
  BadgeComponent,
  type BadgeColor,
  type BadgeVariant,
} from '@shared/components/ui-elements/badge/badge.component';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { InstructorBadgeComponent } from '@shared/components/ui-elements/instructor-badge/instructor-badge.component';
import { deduplicateInstructors } from '@shared/utils/instructor.utils';
import { matchesSearch } from '@shared/utils/matches-search';

import {
  isAdminSessionEditable,
  sessionImmutabilityMessage,
  type AdminModuleScheduleApiDto,
  type AdminModuleSessionApiDto,
  type AdminSessionInstructorApiDto,
  type ScheduleCancellationTarget,
} from '../training-catalog.models';

type ModuleCell = TemplateRef<DataTableCellContext<TrainingModuleApiDto>>;

interface SessionStatusDisplay {
  readonly label: string;
  readonly variant: BadgeVariant;
  readonly color: BadgeColor;
}

const SESSION_STATUS_DISPLAY: Record<string, SessionStatusDisplay> = {
  SCHEDULED: { label: 'Programado', variant: 'soft', color: 'primary' },
  OPEN: { label: 'Inscripción abierta', variant: 'soft', color: 'success' },
  IN_PROGRESS: { label: 'En curso', variant: 'soft', color: 'primary' },
  FULL: { label: 'Cupo lleno', variant: 'soft', color: 'warning' },
  FINISHED: { label: 'Finalizado', variant: 'soft', color: 'default' },
  CANCELLED: { label: 'Cancelado', variant: 'soft', color: 'danger' },
};

@Component({
  selector: 'app-training-catalog-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgIcon,
    ButtonComponent,
    BadgeComponent,
    CardComponent,
    DataTable,
    EmptyStateComponent,
    FilterBar,
    InstructorBadgeComponent,
  ],
  providers: [provideIcons({ lucideLock, lucidePencil, lucideTrash2 })],
  templateUrl: './training-catalog-list.html',
})
export class TrainingCatalogList {
  /** Filas del catálogo de módulos. */
  readonly modules = input.required<readonly TrainingModuleApiDto[]>();

  /** Programaciones administrativas creadas para los módulos del catálogo. */
  readonly sessions = input<readonly AdminModuleSessionApiDto[]>([]);

  /** Indica si el usuario puede editar o eliminar módulos del catálogo. */
  readonly canManageCatalog = input(true);

  /** Alta de un módulo nuevo. */
  readonly create = output<void>();

  /** Edición de la fila elegida. */
  readonly edit = output<TrainingModuleApiDto>();

  /** Baja de la fila elegida. */
  readonly remove = output<TrainingModuleApiDto>();

  /** Abre el modal de programación (fecha y horas). */
  readonly openSession = output<TrainingModuleApiDto>();

  /** Abre el modal en modo edición para una programación existente. */
  readonly editSession = output<AdminModuleSessionApiDto>();

  /** Solicita cancelar una programación activa antes de su finalización. */
  readonly cancelSession = output<AdminModuleSessionApiDto>();

  /** Solicita cancelar una sola sesión de una programación. */
  readonly cancelSchedule = output<ScheduleCancellationTarget>();

  private readonly nameCell = viewChild.required<ModuleCell>('nameCell');
  private readonly linesCell = viewChild.required<ModuleCell>('linesCell');
  private readonly descriptionCell = viewChild.required<ModuleCell>('descriptionCell');
  private readonly actionsCell = viewChild.required<ModuleCell>('actionsCell');

  protected readonly columns = computed<readonly DataTableColumn<TrainingModuleApiDto>[]>(() => [
    { key: 'name', header: 'Nombre', cell: this.nameCell(), unlabeledOnMobile: true },
    { key: 'lines', header: 'Líneas', cell: this.linesCell() },
    { key: 'description', header: 'Descripción', cell: this.descriptionCell(), unlabeledOnMobile: true },
    {
      key: 'actions',
      header: 'Acciones',
      cell: this.actionsCell(),
      align: 'end',
      pinned: true,
      unlabeledOnMobile: true,
    },
  ]);

  protected readonly trackModule = (module: TrainingModuleApiDto): number => module.id;

  /** Mapa de programaciones agrupadas por id de módulo. */
  protected readonly sessionsByModule = computed(() => {
    const grouped = new Map<number, AdminModuleSessionApiDto[]>();
    for (const session of this.sessions()) {
      const list = grouped.get(session.trainingModuleId) ?? [];
      list.push(session);
      grouped.set(session.trainingModuleId, list);
    }
    return grouped;
  });

  /** Filtros activos; los guarda el padre para que sobrevivan a una recarga. */
  readonly filterValues = model<FilterValues>({});

  protected readonly filters = computed<readonly FilterDefinition[]>(() => {
    const lines = new Map(
      this.modules().flatMap((module) => module.trainingLines.map((line) => [line.code, line.name])),
    );
    return [
      {
        key: 'search',
        type: 'search',
        label: 'Buscar módulo',
        placeholder: 'Nombre o descripción',
      },
      {
        key: 'line',
        label: 'Línea',
        placeholder: 'Todas',
        options: [...lines]
          .map(([code, name]) => ({ value: code, label: `${code} · ${name}` }))
          .sort((a, b) => a.label.localeCompare(b.label, 'es')),
      },
      {
        key: 'programming',
        label: 'Programación',
        placeholder: 'Todas',
        options: [
          { value: 'active', label: 'Con programación vigente' },
          { value: 'none', label: 'Sin programación vigente' },
        ],
      },
    ];
  });

  protected readonly visibleModules = computed(() => {
    const { search = '', line = '', programming = '' } = this.filterValues();
    return this.modules().filter(
      (module) =>
        matchesSearch(`${module.name} ${module.description ?? ''}`, search) &&
        (!line || module.trainingLines.some((item) => item.code === line)) &&
        (!programming ||
          (programming === 'active') ===
            this.sessionsOf(module.id).some((session) => this.canEditSession(session))),
    );
  });

  protected readonly hasVisibleSessions = computed(() =>
    this.visibleModules().some((module) => this.sessionsOf(module.id).length > 0),
  );

  /**
   * Programaciones asociadas a un módulo concreto.
   *
   * @param moduleId - Identificador del módulo.
   */
  protected sessionsOf(moduleId: number): readonly AdminModuleSessionApiDto[] {
    return this.sessionsByModule().get(moduleId) ?? [];
  }

  /**
   * Indica si la programación aún admite cambios antes de finalizar.
   *
   * @param session - Programación evaluada.
   */
  protected canEditSession(session: AdminModuleSessionApiDto): boolean {
    return isAdminSessionEditable(session);
  }

  /**
   * Etiqueta y estilo visual unificados del badge según estado de programación.
   *
   * @param status - Código de estado devuelto por la API.
   */
  protected sessionStatusDisplay(status: string): SessionStatusDisplay {
    return SESSION_STATUS_DISPLAY[status] ?? { label: status, variant: 'soft', color: 'default' };
  }

  /**
   * Resumen de cupo e inscritos (`4 / 25 inscritos` o `8 inscritos · Sin cupo límite`).
   *
   * @param session - Programación evaluada.
   */
  protected capacitySummary(session: AdminModuleSessionApiDto): string {
    if (session.capacity === null) {
      return `${session.enrolledCount} inscritos · Sin cupo límite`;
    }
    return `${session.enrolledCount} / ${session.capacity} inscritos`;
  }

  /**
   * Lugar formateado de un bloque horario (`Lugar · Detalles`).
   *
   * @param block - Bloque horario de la programación.
   */
  protected blockLocation(block: AdminModuleScheduleApiDto): string {
    const parts = [block.facilityName?.trim(), block.customLocation?.trim()].filter(
      (part): part is string => Boolean(part && part.length > 0),
    );
    return parts.length > 0
      ? parts.join(' · ')
      : block.modality === 'VIRTUAL'
        ? 'Enlace por confirmar'
        : 'Lugar por confirmar';
  }

  /**
   * Formatea fecha y rango horario de un bloque (`YYYY-MM-DD · HH:mm–HH:mm`).
   *
   * @param block - Bloque horario de la programación.
   */
  protected blockScheduleLabel(block: AdminModuleScheduleApiDto): string {
    const start = block.startTime.slice(0, 5);
    const end = block.endTime.slice(0, 5);
    return `${block.sessionDate} · ${start}–${end}`;
  }

  /**
   * Lista deduplicada de disertantes asignados a los bloques de la programación.
   *
   * @param session - Programación evaluada.
   */
  protected sessionInstructors(
    session: AdminModuleSessionApiDto,
  ): readonly AdminSessionInstructorApiDto[] {
    return deduplicateInstructors(
      session.schedules
        .filter((block) => block.status !== 'CANCELLED')
        .map((block) => block.instructor),
    );
  }

  /**
   * Motivo legible de bloqueo cuando la programación es inmutable.
   *
   * @param session - Programación evaluada.
   */
  protected lockNotice(session: AdminModuleSessionApiDto): string {
    return sessionImmutabilityMessage(session);
  }
}
