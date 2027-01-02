import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subject, catchError, map, switchMap, tap } from 'rxjs';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { problemDetailMessage } from '@core/utils/http-error.utils';

import { TrainingModuleService } from '../services/training-module';
import type {
  AdminModuleSessionApiDto,
  FacilityApiDto,
  InternalInstructorCandidateApiDto,
  TrainingSessionDraft,
} from '../training-catalog.models';
import { TrainingCatalogSessionModal } from './training-catalog-session-modal';

/** Programación guardada: `session` solo viene al editar; el alta no devuelve la vista administrativa. */
export interface SavedSession {
  readonly moduleName: string;
  readonly session: AdminModuleSessionApiDto | null;
}

/**
 * Formulario de programación con su guardado y la búsqueda de disertantes; lo comparten el catálogo
 * y los módulos programados.
 */
@Component({
  selector: 'app-session-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TrainingCatalogSessionModal],
  template: `
    <app-training-catalog-session-modal
      [open]="open()"
      [module]="module()"
      [modules]="modules()"
      [session]="session()"
      [facilities]="facilities()"
      [instructorCandidates]="candidates()"
      [searchingInstructors]="searching()"
      [instructorSearchError]="searchError()"
      [saveError]="saveError()"
      [submitting]="submitting()"
      (instructorSearchChange)="search$.next($event)"
      (closed)="closed.emit()"
      (saved)="save($event)"
      (cancelRequested)="cancelRequested.emit($event)"
      (facilitySaved)="onFacilitySaved($event)"
    />
  `,
  host: { class: 'contents' },
})
export class SessionEditor {
  private readonly service = inject(TrainingModuleService);
  private readonly destroyRef = inject(DestroyRef);

  /** Muestra el formulario. */
  readonly open = input(false);

  /** Módulo a programar; sin él, el formulario pide elegirlo entre `modules`. */
  readonly module = input<TrainingModuleApiDto | null>(null);

  /** Catálogo del que se elige el módulo. */
  readonly modules = input<readonly TrainingModuleApiDto[]>([]);

  /** Programación a editar; `null` para crear una. */
  readonly session = input<AdminModuleSessionApiDto | null>(null);

  /** Lugares registrados; incorpora los que se añadan desde el formulario. */
  readonly facilities = model<readonly FacilityApiDto[]>([]);

  /** Cierre sin guardar. */
  readonly closed = output<void>();

  /** Programación creada o editada. */
  readonly saved = output<SavedSession>();

  /** Se pidió cancelar la programación en edición. */
  readonly cancelRequested = output<AdminModuleSessionApiDto>();

  protected readonly candidates = signal<readonly InternalInstructorCandidateApiDto[]>([]);
  protected readonly searching = signal(false);
  protected readonly searchError = signal('');
  protected readonly saveError = signal('');
  protected readonly submitting = signal(false);
  protected readonly search$ = new Subject<string>();

  constructor() {
    effect(() => {
      if (this.open()) {
        untracked(() => {
          this.candidates.set([]);
          this.searching.set(false);
          this.searchError.set('');
          this.saveError.set('');
        });
      }
    });

    this.search$
      .pipe(
        tap(() => {
          this.searching.set(true);
          this.searchError.set('');
        }),
        switchMap((query) =>
          this.service.searchInstructorCandidates(query).pipe(
            catchError((error: unknown) => {
              this.searching.set(false);
              this.searchError.set(
                problemDetailMessage(error, 'No se pudieron buscar dirigentes con cuenta activa.'),
              );
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((candidates) => {
        this.candidates.set(candidates);
        this.searching.set(false);
      });
  }

  protected onFacilitySaved(facility: FacilityApiDto): void {
    this.facilities.update((items) => [
      ...items.filter((item) => item.id !== facility.id),
      facility,
    ]);
  }

  protected save(draft: TrainingSessionDraft): void {
    if (this.submitting()) {
      return;
    }
    const current = this.session();
    const partNumbers = freePartNumbers(current, draft.schedules.length);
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
    const request: Observable<AdminModuleSessionApiDto | null> = current
      ? this.service.updateSession(current.id, payload)
      : this.service.createSession(draft.module.id, payload).pipe(map(() => null));

    this.submitting.set(true);
    this.saveError.set('');
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (session) => {
        this.submitting.set(false);
        this.saved.emit({ moduleName: draft.module.name, session });
      },
      error: (error: unknown) => {
        this.submitting.set(false);
        this.saveError.set(
          problemDetailMessage(error, 'No se pudo guardar la programación. Intenta de nuevo.'),
        );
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
