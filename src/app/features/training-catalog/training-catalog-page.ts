/**
 * Administración del catálogo de módulos de formación y alta de programaciones
 * (`ADMIN`, `DISTRICT_SECRETARY` y `ADULT_RESOURCES_COORDINATOR` para programar).
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, forkJoin, map, switchMap, tap } from 'rxjs';

import { CATALOG_ADMIN_ROLES } from '@core/models/auth-roles';
import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { AuthSessionService } from '@core/services/auth-session.service';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import type { FilterValues } from '@shared/components/form-controls/filter-bar/filter-bar';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
import { StateCard } from '@shared/components/state-card';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';

import { TrainingCatalogCancelSessionDialog } from './components/training-catalog-cancel-session-dialog';
import { TrainingCatalogDeleteDialog } from './components/training-catalog-delete-dialog';
import { TrainingCatalogFormModal } from './components/training-catalog-form-modal';
import { TrainingCatalogList } from './components/training-catalog-list';
import { TrainingCatalogSessionModal } from './components/training-catalog-session-modal';
import { FacilityService } from './services/facility';
import { TrainingModuleService } from './services/training-module';
import type {
  AdminModuleSessionApiDto,
  CatalogTrainingLineDto,
  FacilityApiDto,
  InternalInstructorCandidateApiDto,
  ScheduleCancellationTarget,
  TrainingSessionDraft,
  UnreachableLevelApiDto,
  WriteTrainingModuleDto,
} from './training-catalog.models';

@Component({
  selector: 'app-training-catalog-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ButtonComponent,
    CardComponent,
    ReasonDialogComponent,
    StateCard,
    TrainingCatalogList,
    TrainingCatalogFormModal,
    TrainingCatalogDeleteDialog,
    TrainingCatalogSessionModal,
    TrainingCatalogCancelSessionDialog,
  ],
  templateUrl: './training-catalog-page.html',
})
export class TrainingCatalogPage {
  private readonly catalog = inject(TrainingModuleService);
  private readonly facilityService = inject(FacilityService);
  private readonly auth = inject(AuthSessionService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly canEditCatalog = computed(
    () => !this.auth.isAuthenticated() || this.auth.hasAnyRole(...CATALOG_ADMIN_ROLES),
  );

  protected readonly modules = signal<readonly TrainingModuleApiDto[]>([]);
  protected readonly sessions = signal<readonly AdminModuleSessionApiDto[]>([]);
  protected readonly trainingLines = signal<readonly CatalogTrainingLineDto[]>([]);
  protected readonly facilities = signal<readonly FacilityApiDto[]>([]);
  protected readonly moduleFilters = signal<FilterValues>({});
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly retryable = signal(false);
  protected readonly modalOpen = signal(false);
  protected readonly editing = signal<TrainingModuleApiDto | null>(null);
  protected readonly saveError = signal('');
  protected readonly submitting = signal(false);
  /** Niveles que la última edición dejó sin alcanzar su mínimo obligatorio. */
  protected readonly unreachableLevels = signal<readonly UnreachableLevelApiDto[]>([]);
  protected readonly deleting = signal<TrainingModuleApiDto | null>(null);
  protected readonly deleteError = signal('');
  protected readonly deleteSubmitting = signal(false);
  protected readonly sessionModule = signal<TrainingModuleApiDto | null>(null);
  protected readonly editingSession = signal<AdminModuleSessionApiDto | null>(null);
  protected readonly sessionError = signal('');
  protected readonly sessionSubmitting = signal(false);
  protected readonly sessionNotice = signal('');
  protected readonly cancellingSession = signal<AdminModuleSessionApiDto | null>(null);
  protected readonly cancelSessionError = signal('');
  protected readonly cancelSessionSubmitting = signal(false);
  protected readonly cancellingSchedule = signal<ScheduleCancellationTarget | null>(null);
  protected readonly cancelScheduleError = signal('');
  protected readonly cancelScheduleSubmitting = signal(false);
  protected readonly instructorCandidates = signal<readonly InternalInstructorCandidateApiDto[]>(
    [],
  );
  protected readonly searchingInstructors = signal(false);
  protected readonly instructorSearchError = signal('');

  private readonly sessionNoticeBox = viewChild<ElementRef<HTMLElement>>('sessionNoticeBox');
  private readonly unreachableBox = viewChild<ElementRef<HTMLElement>>('unreachableBox');

  private readonly instructorSearch$ = new Subject<string>();

  constructor() {
    this.watchInstructorSearch();
    this.load();

    // Los avisos están arriba y la acción suele hacerse desde una fila lejana.
    effect(() => {
      this.sessionNotice();
      this.sessionNoticeBox()?.nativeElement.scrollIntoView?.({ block: 'center' });
    });
    effect(() => {
      this.unreachableLevels();
      this.unreachableBox()?.nativeElement.scrollIntoView?.({ block: 'center' });
    });
  }

  /** Recarga tras un error transitorio. */
  protected retry(): void {
    this.load();
  }

  /** Abre el modal en modo alta. */
  protected openCreate(): void {
    this.saveError.set('');
    this.editing.set(null);
    this.modalOpen.set(true);
  }

  /**
   * Abre el modal con el módulo elegido.
   *
   * @param module - Fila del listado.
   */
  protected openEdit(module: TrainingModuleApiDto): void {
    this.saveError.set('');
    this.editing.set(module);
    this.modalOpen.set(true);
  }

  /** Cierra el modal. */
  protected closeModal(): void {
    this.modalOpen.set(false);
    this.editing.set(null);
    this.saveError.set('');
    this.submitting.set(false);
  }

  /**
   * Abre la confirmación de baja.
   *
   * @param module - Fila del listado.
   */
  protected openDelete(module: TrainingModuleApiDto): void {
    this.deleteError.set('');
    this.deleting.set(module);
  }

  /** Cierra el diálogo de baja. */
  protected closeDelete(): void {
    this.deleting.set(null);
    this.deleteError.set('');
    this.deleteSubmitting.set(false);
  }

  /**
   * Abre el modal de programación para un módulo del catálogo de módulos.
   *
   * @param module - Fila elegida.
   */
  protected openSession(module: TrainingModuleApiDto): void {
    this.sessionError.set('');
    this.sessionNotice.set('');
    this.instructorCandidates.set([]);
    this.instructorSearchError.set('');
    this.searchingInstructors.set(false);
    this.editingSession.set(null);
    this.sessionModule.set(module);
  }

  /**
   * Abre el modal de programación en modo edición con los datos de una programación existente.
   *
   * @param session - Programación seleccionada.
   */
  protected openEditSession(session: AdminModuleSessionApiDto): void {
    this.sessionError.set('');
    this.sessionNotice.set('');
    this.instructorCandidates.set([]);
    this.instructorSearchError.set('');
    this.searchingInstructors.set(false);
    const module = this.modules().find((item) => item.id === session.trainingModuleId) ?? {
      id: session.trainingModuleId,
      name: session.moduleName,
      description: '',
      trainingLines: [],
    };
    this.editingSession.set(session);
    this.sessionModule.set(module);
  }

  /**
   * Dispara la búsqueda de dirigentes activos para el selector de disertante interno.
   *
   * @param query - Texto ingresado por el responsable.
   */
  protected searchInstructors(query: string): void {
    this.instructorSearch$.next(query);
  }

  /**
   * Añade o reemplaza un lugar registrado desde el formulario de programación.
   *
   * @param facility - Lugar guardado.
   */
  protected onFacilitySaved(facility: FacilityApiDto): void {
    this.facilities.update((items) => [
      ...items.filter((item) => item.id !== facility.id),
      facility,
    ]);
  }

  /** Cierra el modal de programación. */
  protected closeSession(): void {
    this.sessionModule.set(null);
    this.editingSession.set(null);
    this.sessionError.set('');
    this.sessionSubmitting.set(false);
  }

  /**
   * Abre la confirmación explícita para cancelar una programación antes de su finalización.
   *
   * @param session - Programación elegida.
   */
  protected openCancelSession(session: AdminModuleSessionApiDto): void {
    this.closeSession();
    this.cancelSessionError.set('');
    this.sessionNotice.set('');
    this.cancellingSession.set(session);
  }

  /** Cierra el diálogo de cancelación de programación. */
  protected closeCancelSession(): void {
    this.cancellingSession.set(null);
    this.cancelSessionError.set('');
    this.cancelSessionSubmitting.set(false);
  }

  /**
   * Ejecuta `POST /api/v1/admin/sessions/{id}/cancel` tras confirmación explícita.
   *
   * @param reason - Motivo opcional ingresado por el responsable.
   */
  protected confirmCancelSession(reason: string): void {
    const current = this.cancellingSession();
    if (!current) {
      return;
    }

    this.cancelSessionSubmitting.set(true);
    this.cancelSessionError.set('');
    this.catalog
      .cancelSession(current.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.cancelSessionSubmitting.set(false);
          this.sessions.update((list) =>
            list.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.sessionNotice.set(
            `Programación de «${updated.moduleName}» cancelada. El calendario ya refleja el estado Cancelado.`,
          );
          this.closeCancelSession();
        },
        error: (err: unknown) => {
          this.cancelSessionSubmitting.set(false);
          this.cancelSessionError.set(
            problemDetailMessage(err, 'No se pudo cancelar la programación. Intenta de nuevo.'),
          );
        },
      });
  }

  /**
   * Abre la confirmación para cancelar una sola sesión.
   *
   * @param target - Sesión elegida y su programación.
   */
  protected openCancelSchedule(target: ScheduleCancellationTarget): void {
    this.cancelScheduleError.set('');
    this.sessionNotice.set('');
    this.cancellingSchedule.set(target);
  }

  /** Cierra la confirmación sin cancelar la sesión. */
  protected closeCancelSchedule(): void {
    this.cancellingSchedule.set(null);
  }

  /**
   * Cancela la sesión elegida y actualiza su programación en el listado.
   *
   * @param reason - Motivo opcional.
   */
  protected confirmCancelSchedule(reason: string): void {
    const target = this.cancellingSchedule();
    if (!target) {
      return;
    }

    this.cancelScheduleSubmitting.set(true);
    this.cancelScheduleError.set('');
    this.catalog
      .cancelSchedule(target.session.id, target.schedule.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (updated) => {
          this.cancelScheduleSubmitting.set(false);
          this.sessions.update((list) =>
            list.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.sessionNotice.set(
            `Sesión del ${target.schedule.sessionDate} de «${updated.moduleName}» cancelada.`,
          );
          this.closeCancelSchedule();
        },
        error: (err: unknown) => {
          this.cancelScheduleSubmitting.set(false);
          this.cancelScheduleError.set(
            problemDetailMessage(err, 'No se pudo cancelar la sesión. Intenta de nuevo.'),
          );
        },
      });
  }

  /** `DELETE /api/v1/admin/modules/{id}`. */
  protected confirmDelete(): void {
    const current = this.deleting();
    if (!current) {
      return;
    }

    this.deleteSubmitting.set(true);
    this.deleteError.set('');
    this.catalog
      .remove(current.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.deleteSubmitting.set(false);
          this.closeDelete();
          this.load();
        },
        error: (err: unknown) => {
          this.deleteSubmitting.set(false);
          this.deleteError.set(
            problemDetailMessage(err, 'No se pudo eliminar el módulo. Intenta de nuevo.'),
          );
        },
      });
  }

  /**
   * POST o PUT según el modo del modal.
   *
   * @param draft - Valores del formulario.
   */
  protected save(draft: WriteTrainingModuleDto): void {
    this.submitting.set(true);
    this.saveError.set('');
    const current = this.editing();
    const request$ = current
      ? this.catalog
          .update(current.id, draft)
          .pipe(map(({ unreachableLevels }) => unreachableLevels ?? []))
      : this.catalog.create(draft).pipe(map(() => []));

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (unreachableLevels) => {
        this.submitting.set(false);
        this.unreachableLevels.set(unreachableLevels);
        this.closeModal();
        this.load();
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.saveError.set(
          problemDetailMessage(err, 'No se pudo guardar el módulo. Intenta de nuevo.'),
        );
      },
    });
  }

  /**
   * Publica una programación con los bloques de horario.
   *
   * @param draft - Sesiones, cupo y estado de las inscripciones.
   */
  protected saveSession(draft: TrainingSessionDraft): void {
    const module = this.sessionModule();
    if (!module) {
      return;
    }

    const currentSession = this.editingSession();
    const partNumbers = freePartNumbers(currentSession, draft.schedules.length);
    const payload = {
      isRegistrationOpen: draft.isRegistrationOpen,
      capacity: draft.capacity,
      schedules: draft.schedules.map((block, index) => ({
        ...(block.id !== undefined ? { id: block.id } : {}),
        sessionDate: block.sessionDate,
        startTime: toTimeApi(block.startTime),
        endTime: toTimeApi(block.endTime),
        partNumber: partNumbers[index]!,
        modality: block.modality,
        instructor: block.instructor,
        ...(block.facilityId !== null ? { facilityId: block.facilityId } : {}),
        ...(block.customLocation ? { customLocation: block.customLocation } : {}),
      })),
    };

    this.sessionSubmitting.set(true);
    this.sessionError.set('');

    if (currentSession) {
      this.catalog
        .updateSession(currentSession.id, payload)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (updated) => {
            this.sessionSubmitting.set(false);
            this.sessions.update((list) =>
              list.map((item) => (item.id === updated.id ? updated : item)),
            );
            this.sessionNotice.set(
              `Programación de «${module.name}» actualizada. Los cambios ya se reflejan en el calendario.`,
            );
            this.closeSession();
          },
          error: (err: unknown) => {
            this.sessionSubmitting.set(false);
            this.sessionError.set(
              problemDetailMessage(err, 'No se pudo actualizar la programación. Intenta de nuevo.'),
            );
          },
        });
      return;
    }

    this.catalog
      .createSession(module.id, payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.sessionSubmitting.set(false);
          this.sessionNotice.set(
            `Programación de «${module.name}» publicada. Ya aparece en el calendario.`,
          );
          this.closeSession();
          this.load();
        },
        error: (err: unknown) => {
          this.sessionSubmitting.set(false);
          this.sessionError.set(
            problemDetailMessage(err, 'No se pudo abrir la programación. Intenta de nuevo.'),
          );
        },
      });
  }

  private watchInstructorSearch(): void {
    this.instructorSearch$
      .pipe(
        tap(() => {
          this.searchingInstructors.set(true);
          this.instructorSearchError.set('');
        }),
        switchMap((query) =>
          this.catalog.searchInstructorCandidates(query).pipe(
            catchError((err: unknown) => {
              this.searchingInstructors.set(false);
              this.instructorSearchError.set(
                problemDetailMessage(
                  err,
                  'No se pudieron buscar dirigentes con cuenta activa.',
                ),
              );
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((candidates) => {
        this.instructorCandidates.set(candidates);
        this.searchingInstructors.set(false);
      });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.retryable.set(false);
    forkJoin({
      modules: this.catalog.list(),
      lines: this.catalog.listLines(),
      facilities: this.facilityService.list(),
      sessions: this.catalog.listSessions(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ modules, lines, facilities, sessions }) => {
          this.modules.set(modules);
          this.trainingLines.set(lines);
          this.facilities.set(facilities);
          this.sessions.set(sessions);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.error.set(
            problemDetailMessage(err, 'No se pudieron cargar los módulos. Intenta de nuevo.'),
          );
          this.retryable.set(isRetryableHttpError(err));
        },
      });
  }
}

/** Números de parte correlativos que no usa ninguna sesión cancelada, que conserva el suyo. */
function freePartNumbers(session: AdminModuleSessionApiDto | null, count: number): number[] {
  const taken = new Set(
    session?.schedules
      .filter((block) => block.status === 'CANCELLED')
      .map((block) => block.partNumber),
  );
  const free: number[] = [];
  for (let part = 1; free.length < count; part++) {
    if (!taken.has(part)) {
      free.push(part);
    }
  }
  return free;
}

function toTimeApi(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}
