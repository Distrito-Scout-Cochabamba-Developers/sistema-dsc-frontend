import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { type Observable, forkJoin } from 'rxjs';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  FilterBar,
  type FilterDefinition,
  type FilterValues,
} from '@shared/components/form-controls/filter-bar/filter-bar';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
import { StateCard } from '@shared/components/state-card';
import { BadgeComponent, type BadgeColor } from '@shared/components/ui-elements/badge/badge.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { formatDate } from '@shared/utils/format-date';
import { deduplicateInstructors } from '@shared/utils/instructor.utils';
import { matchesSearch } from '@shared/utils/matches-search';

import { type SavedSession, SessionEditor } from './components/session-editor';
import { TrainingCatalogCancelSessionDialog } from './components/training-catalog-cancel-session-dialog';
import { FacilityService } from './services/facility';
import { TrainingModuleService } from './services/training-module';
import {
  isAdminSessionEditable,
  type AdminModuleScheduleApiDto,
  type AdminModuleSessionApiDto,
  type AdminSessionInstructorApiDto,
  type FacilityApiDto,
  type ScheduleCancellationTarget,
} from './training-catalog.models';

type SessionCell = TemplateRef<DataTableCellContext<AdminModuleSessionApiDto>>;

/** Solo se señalan los estados que se apartan de una programación pendiente normal. */
const STATUS_BADGES: Record<string, { readonly label: string; readonly color: BadgeColor }> = {
  IN_PROGRESS: { label: 'En curso', color: 'primary' },
  FULL: { label: 'Cupo lleno', color: 'warning' },
  FINISHED: { label: 'Finalizado', color: 'default' },
  CANCELLED: { label: 'Cancelado', color: 'danger' },
};

const SPANISH_LIST = new Intl.ListFormat('es', { type: 'conjunction' });

/** Aviso de las inscripciones canceladas al asignar disertantes. */
function cancelledEnrollmentsMessage(names: readonly string[]): string {
  const people = SPANISH_LIST.format(names);
  return names.length === 1
    ? `Se canceló la inscripción de ${people} porque ahora es disertante de este módulo.`
    : `Se cancelaron las inscripciones de ${people} porque ahora son disertantes de este módulo.`;
}

/** Módulos programados: consulta, alta, edición y cancelación. */
@Component({
  selector: 'app-scheduled-modules-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DataTable,
    FilterBar,
    ReasonDialogComponent,
    SessionEditor,
    StateCard,
    TrainingCatalogCancelSessionDialog,
  ],
  templateUrl: './scheduled-modules-page.html',
})
export class ScheduledModulesPage {
  private readonly service = inject(TrainingModuleService);
  private readonly facilityService = inject(FacilityService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly moduleCell = viewChild.required<SessionCell>('moduleCell');
  private readonly schedulesCell = viewChild.required<SessionCell>('schedulesCell');
  private readonly instructorsCell = viewChild.required<SessionCell>('instructorsCell');
  private readonly enrolledCell = viewChild.required<SessionCell>('enrolledCell');
  private readonly actionsCell = viewChild.required<SessionCell>('actionsCell');

  protected readonly modules = signal<readonly TrainingModuleApiDto[]>([]);
  protected readonly facilities = signal<readonly FacilityApiDto[]>([]);
  protected readonly sessions = signal<readonly AdminModuleSessionApiDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly editorOpen = signal(false);
  protected readonly editing = signal<AdminModuleSessionApiDto | null>(null);
  protected readonly cancelling = signal<AdminModuleSessionApiDto | null>(null);
  protected readonly cancellingSchedule = signal<ScheduleCancellationTarget | null>(null);
  protected readonly cancelBusy = signal(false);
  protected readonly cancelError = signal('');
  protected readonly filterValues = signal<FilterValues>({ status: 'active' });

  protected readonly filters: readonly FilterDefinition[] = [
    {
      key: 'search',
      type: 'search',
      label: 'Buscar',
      placeholder: 'Módulo, disertante o lugar',
    },
    {
      key: 'status',
      label: 'Estado',
      placeholder: 'Todos',
      options: [
        { value: 'active', label: 'Vigentes' },
        { value: 'finished', label: 'Finalizados' },
        { value: 'cancelled', label: 'Cancelados' },
      ],
    },
  ];

  protected readonly columns = computed<readonly DataTableColumn<AdminModuleSessionApiDto>[]>(
    () => [
      { key: 'module', header: 'Módulo', cell: this.moduleCell(), unlabeledOnMobile: true },
      { key: 'schedules', header: 'Sesiones', cell: this.schedulesCell(), unlabeledOnMobile: true },
      { key: 'instructors', header: 'Disertante', cell: this.instructorsCell() },
      { key: 'enrolled', header: 'Inscritos', cell: this.enrolledCell() },
      {
        key: 'actions',
        header: 'Acciones',
        cell: this.actionsCell(),
        align: 'end',
        pinned: true,
        unlabeledOnMobile: true,
      },
    ],
  );

  /** Primero las vigentes, de la más próxima a la más lejana; después las pasadas, de la más reciente a la más antigua. */
  protected readonly visible = computed(() => {
    const { search = '', status = '' } = this.filterValues();
    const matching = this.sessions().filter(
      (session) =>
        (!status || this.stateOf(session) === status) &&
        matchesSearch(
          [
            session.moduleName,
            ...session.schedules.flatMap((block) => [
              block.instructor?.fullName ?? '',
              this.where(block),
            ]),
          ].join(' '),
          search,
        ),
    );
    const byStart = (a: AdminModuleSessionApiDto, b: AdminModuleSessionApiDto): number =>
      Date.parse(a.startsAt) - Date.parse(b.startsAt);
    return [
      ...matching.filter((session) => this.canEdit(session)).sort(byStart),
      ...matching.filter((session) => !this.canEdit(session)).sort((a, b) => byStart(b, a)),
    ];
  });

  protected readonly trackSession = (session: AdminModuleSessionApiDto): number => session.id;

  constructor() {
    this.load();
  }

  /** Carga las programaciones y lo necesario para programar. */
  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      modules: this.service.list(),
      facilities: this.facilityService.list(),
      sessions: this.service.listSessions(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ modules, facilities, sessions }) => {
          this.modules.set(modules);
          this.facilities.set(facilities);
          this.sessions.set(sessions);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(problemDetailMessage(error, 'Intenta de nuevo en unos minutos.'));
        },
      });
  }

  /**
   * Abre el formulario.
   *
   * @param session - Programación a editar; `null` para elegir un módulo y programarlo.
   */
  protected openEditor(session: AdminModuleSessionApiDto | null): void {
    this.editing.set(session);
    this.editorOpen.set(true);
  }

  protected onSaved({ moduleName, session }: SavedSession): void {
    this.editorOpen.set(false);
    if (session) {
      this.replace(session);
      this.toasts.success(`Programación de «${moduleName}» actualizada.`);
      const names = session.cancelledEnrollments ?? [];
      if (names.length > 0) {
        this.toasts.info(cancelledEnrollmentsMessage(names), { durationMs: null });
      }
      return;
    }
    this.toasts.success(`«${moduleName}» programado. Ya aparece en el calendario.`);
    this.load();
  }

  protected openCancel(session: AdminModuleSessionApiDto): void {
    this.editorOpen.set(false);
    this.cancelError.set('');
    this.cancelling.set(session);
  }

  protected confirmCancel(reason: string): void {
    const session = this.cancelling();
    if (session) {
      this.cancel(
        this.service.cancelSession(session.id, reason),
        `Programación de «${session.moduleName}» cancelada.`,
      );
    }
  }

  protected closeCancelSchedule(): void {
    this.cancellingSchedule.set(null);
    this.cancelError.set('');
  }

  protected confirmCancelSchedule(reason: string): void {
    const target = this.cancellingSchedule();
    if (target) {
      this.cancel(
        this.service.cancelSchedule(target.session.id, target.schedule.id, reason),
        `Sesión del ${this.when(target.schedule)} de «${target.session.moduleName}» cancelada.`,
      );
    }
  }

  protected canEdit(session: AdminModuleSessionApiDto): boolean {
    return isAdminSessionEditable(session);
  }

  protected canCancelSchedule(
    session: AdminModuleSessionApiDto,
    block: AdminModuleScheduleApiDto,
  ): boolean {
    return session.schedules.length > 1 && block.status !== 'CANCELLED' && this.canEdit(session);
  }

  protected statusBadge(status: string): (typeof STATUS_BADGES)[string] | undefined {
    return STATUS_BADGES[status];
  }

  protected instructors(
    session: AdminModuleSessionApiDto,
  ): readonly AdminSessionInstructorApiDto[] {
    return deduplicateInstructors(
      session.schedules
        .filter((block) => block.status !== 'CANCELLED' || session.status === 'CANCELLED')
        .map((block) => block.instructor),
    );
  }

  /**
   * Día y horario de una sesión.
   *
   * @param block - Sesión de la programación.
   */
  protected when(block: AdminModuleScheduleApiDto): string {
    return `${formatDate(block.sessionDate)}, ${block.startTime.slice(0, 5)} a ${block.endTime.slice(0, 5)}`;
  }

  /**
   * Lugar con sus detalles, o enlace de una sesión virtual.
   *
   * @param block - Sesión de la programación.
   */
  protected where(block: AdminModuleScheduleApiDto): string {
    const details = [block.facilityName?.trim(), block.customLocation?.trim()].filter(Boolean);
    if (block.modality === 'VIRTUAL') {
      return ['Virtual', ...details].join(' · ');
    }
    return details.join(' · ') || 'Lugar por confirmar';
  }

  private stateOf(session: AdminModuleSessionApiDto): 'active' | 'finished' | 'cancelled' {
    if (this.canEdit(session)) {
      return 'active';
    }
    return session.status === 'CANCELLED' ? 'cancelled' : 'finished';
  }

  private cancel(request: Observable<AdminModuleSessionApiDto>, message: string): void {
    if (this.cancelBusy()) {
      return;
    }
    this.cancelBusy.set(true);
    this.cancelError.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (updated) => {
        this.cancelBusy.set(false);
        this.cancelling.set(null);
        this.cancellingSchedule.set(null);
        this.replace(updated);
        this.toasts.success(message);
      },
      error: (error: unknown) => {
        this.cancelBusy.set(false);
        this.cancelError.set(
          problemDetailMessage(error, 'No se pudo cancelar. Intenta de nuevo.'),
        );
      },
    });
  }

  private replace(updated: AdminModuleSessionApiDto): void {
    this.sessions.update((items) =>
      items.map((item) => (item.id === updated.id ? updated : item)),
    );
  }
}
