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
import { forkJoin, map } from 'rxjs';

import { CATALOG_ADMIN_ROLES } from '@core/models/auth-roles';
import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import type { FilterValues } from '@shared/components/form-controls/filter-bar/filter-bar';
import { StateCard } from '@shared/components/state-card';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';

import { SessionEditor, type SavedSession } from './components/session-editor';
import { TrainingCatalogDeleteDialog } from './components/training-catalog-delete-dialog';
import { TrainingCatalogFormModal } from './components/training-catalog-form-modal';
import { TrainingCatalogList } from './components/training-catalog-list';
import { FacilityService } from './services/facility';
import { TrainingModuleService } from './services/training-module';
import type {
  CatalogTrainingLineDto,
  FacilityApiDto,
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
    StateCard,
    TrainingCatalogList,
    TrainingCatalogFormModal,
    TrainingCatalogDeleteDialog,
    SessionEditor,
  ],
  templateUrl: './training-catalog-page.html',
})
export class TrainingCatalogPage {
  private readonly catalog = inject(TrainingModuleService);
  private readonly facilityService = inject(FacilityService);
  private readonly auth = inject(AuthSessionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly canEditCatalog = computed(
    () => !this.auth.isAuthenticated() || this.auth.hasAnyRole(...CATALOG_ADMIN_ROLES),
  );

  protected readonly modules = signal<readonly TrainingModuleApiDto[]>([]);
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

  private readonly unreachableBox = viewChild<ElementRef<HTMLElement>>('unreachableBox');

  constructor() {
    this.load();

    // El aviso está arriba y la acción suele hacerse desde una fila lejana.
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
   * Abre el formulario para programar un módulo.
   *
   * @param module - Fila elegida.
   */
  protected openSession(module: TrainingModuleApiDto): void {
    this.sessionModule.set(module);
  }

  protected onSessionSaved({ moduleName }: SavedSession): void {
    this.sessionModule.set(null);
    this.toasts.success(
      `Programación de «${moduleName}» publicada. Ya aparece en el calendario.`,
    );
  }

  /** `DELETE /api/v1/admin/modules/{id}`. */
  protected confirmDelete(): void {
    const current = this.deleting();
    if (!current || this.deleteSubmitting()) {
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
          this.toasts.success(`Módulo «${current.name}» eliminado.`);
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
    if (this.submitting()) {
      return;
    }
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
        // El aviso de niveles inalcanzables ya dice que el módulo se guardó.
        if (unreachableLevels.length === 0) {
          this.toasts.success(`Módulo «${draft.name}» ${current ? 'guardado' : 'creado'}.`);
        }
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

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.retryable.set(false);
    forkJoin({
      modules: this.catalog.list(),
      lines: this.catalog.listLines(),
      facilities: this.facilityService.list(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ modules, lines, facilities }) => {
          this.modules.set(modules);
          this.trainingLines.set(lines);
          this.facilities.set(facilities);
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
