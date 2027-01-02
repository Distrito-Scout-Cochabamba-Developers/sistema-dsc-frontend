import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  inject,
  input,
  numberAttribute,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { outputFromObservable, toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { distinctUntilChanged, filter, throwError } from 'rxjs';

import { refreshableResource } from '@core/utils/refreshable-resource';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { RoverProgrammings } from '@shared/components/rover-programmings';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';
import { countModules } from '@shared/utils/count-modules';

import {
  TrainingHistoryForbiddenError,
  TrainingLeaderNotFoundError,
  trainingHistoryErrorMessage,
  unwrapResourceError,
} from './training-history.errors';
import type {
  TaughtModuleEntryDto,
  TrainingHistoryDto,
  TrainingHistoryLeaderDto,
  TrainingLevelEntryDto,
  TrainingModuleEntryDto,
} from './training-history.models';
import { TrainingHistoryService } from './services/training-history.service';

type ModuleCell = TemplateRef<DataTableCellContext<TrainingModuleEntryDto>>;
type LevelCell = TemplateRef<DataTableCellContext<TrainingLevelEntryDto>>;
type TaughtCell = TemplateRef<DataTableCellContext<TaughtModuleEntryDto>>;

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

/**
 * Convierte el parámetro de ruta (texto) o el input directo en identificador de persona.
 *
 * @param value - Identificador, texto numérico o vacío.
 * @returns El identificador, o `null` para el historial propio.
 */
function toPersonId(value: unknown): number | null {
  return value === null || value === undefined || value === '' ? null : numberAttribute(value);
}

function toLoadFailure(error: unknown, ownHistory: boolean): LoadFailure {
  if (error instanceof TrainingLeaderNotFoundError) {
    return ownHistory
      ? {
          title: 'Tu cuenta no tiene un dirigente asociado',
          message: 'Pide a la Secretaría Distrital que vincule tu cuenta con tu registro de dirigente.',
          variant: 'info',
          retryable: false,
        }
      : {
          title: 'Dirigente no encontrado',
          message: error.message,
          variant: 'info',
          retryable: false,
        };
  }
  if (error instanceof TrainingHistoryForbiddenError) {
    return {
      title: 'No puedes ver estos módulos y niveles',
      message: 'Solo el propio dirigente y los roles autorizados pueden consultar estos módulos y niveles.',
      variant: 'danger',
      retryable: false,
    };
  }
  return {
    title: 'No se pudieron cargar los módulos y niveles',
    message: trainingHistoryErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
    variant: 'danger',
    retryable: true,
  };
}

/**
 * Historial formativo de un dirigente: niveles obtenidos y módulos con su estado
 * (aprobado, presentable hoy, uso en nivel y origen), además de los módulos que diserta.
 *
 * @remarks
 * Sin `personId` muestra el historial propio ("Mis módulos y niveles"); con `personId`
 * (input o parámetro de ruta) muestra el de ese dirigente para los roles autorizados (#231).
 * Las acciones de cabecera se proyectan con el atributo `trainingHistoryActions`, y `reload()`
 * vuelve a pedir el historial (p. ej. tras registrar un módulo previo).
 */
@Component({
  selector: 'app-training-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CardComponent,
    DataTable,
    DscDatePipe,
    EmptyStateComponent,
    RouterLink,
    RoverProgrammings,
    SkeletonComponent,
    StateCard,
    StatusBadge,
  ],
  templateUrl: './training-history-page.html',
})
export class TrainingHistoryPage {
  private readonly service = inject(TrainingHistoryService);

  /** Dirigente a mostrar; `null` (por defecto) para el historial de la sesión. */
  readonly personId = input<number | null, unknown>(null, { transform: toPersonId });

  /** Indica si se muestra el historial propio. */
  protected readonly ownHistory = computed(() => this.personId() === null);

  protected readonly history = refreshableResource({
    params: () => ({ personId: this.personId() }),
    stream: ({ params }) => {
      if (params.personId === null) return this.service.getMyHistory();
      if (Number.isNaN(params.personId)) {
        return throwError(
          () => new TrainingLeaderNotFoundError(new HttpErrorResponse({ status: 404 })),
        );
      }
      return this.service.getLeaderHistory(params.personId);
    },
  });

  /** Historial cargado; se conserva durante una recarga. */
  protected readonly data = computed<TrainingHistoryDto | null>(() =>
    this.history.hasValue() ? this.history.value() : null,
  );

  private readonly leader = computed(() =>
    this.history.error() ? null : (this.data()?.leader ?? null),
  );

  /** Emite el dirigente cada vez que se carga su historial. */
  readonly leaderLoaded = outputFromObservable(
    toObservable(this.leader).pipe(
      filter((leader): leader is TrainingHistoryLeaderDto => leader !== null),
      distinctUntilChanged(),
    ),
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.history.error();
    return error ? toLoadFailure(unwrapResourceError(error), this.ownHistory()) : null;
  });

  protected readonly modules = computed(() => this.data()?.modules ?? []);
  protected readonly levels = computed(() => this.data()?.levels ?? []);

  protected readonly approvedCount = computed(
    () => countModules(this.modules().filter((entry) => entry.approved)),
  );
  protected readonly presentableCount = computed(
    () => countModules(this.modules().filter((entry) => entry.presentableToday)),
  );

  protected readonly taughtModules = computed(() => this.data()?.taughtModules ?? []);
  protected readonly deliveredCount = computed(
    () => this.taughtModules().filter((entry) => entry.deliveredSessions > 0).length,
  );
  protected readonly pendingCount = computed(
    () => this.taughtModules().filter((entry) => entry.pendingSessions > 0).length,
  );

  protected readonly isEmpty = computed(
    () =>
      this.modules().length === 0 &&
      this.levels().length === 0 &&
      this.taughtModules().length === 0 &&
      !this.data()?.roverProgrammings?.length,
  );

  private readonly moduleCell = viewChild.required<ModuleCell>('moduleCell');
  private readonly kindCell = viewChild.required<ModuleCell>('kindCell');
  private readonly statusCell = viewChild.required<ModuleCell>('statusCell');
  private readonly approvalDateCell = viewChild.required<ModuleCell>('approvalDateCell');
  private readonly presentableCell = viewChild.required<ModuleCell>('presentableCell');
  private readonly usedInLevelsCell = viewChild.required<ModuleCell>('usedInLevelsCell');
  private readonly moduleOriginCell = viewChild.required<ModuleCell>('moduleOriginCell');
  private readonly levelCell = viewChild.required<LevelCell>('levelCell');
  private readonly grantedOnCell = viewChild.required<LevelCell>('grantedOnCell');
  private readonly levelOriginCell = viewChild.required<LevelCell>('levelOriginCell');
  private readonly taughtModuleCell = viewChild.required<TaughtCell>('taughtModuleCell');
  private readonly deliveredCell = viewChild.required<TaughtCell>('deliveredCell');
  private readonly pendingCell = viewChild.required<TaughtCell>('pendingCell');

  protected readonly moduleColumns = computed<readonly DataTableColumn<TrainingModuleEntryDto>[]>(
    () => [
      { key: 'module', header: 'Módulo', cell: this.moduleCell() },
      { key: 'kind', header: 'Tipo', cell: this.kindCell() },
      { key: 'status', header: 'Estado', cell: this.statusCell() },
      { key: 'approvalDate', header: 'Aprobado el', cell: this.approvalDateCell() },
      { key: 'presentable', header: 'Presentable hoy', cell: this.presentableCell() },
      { key: 'usedInLevels', header: 'Uso en nivel', cell: this.usedInLevelsCell() },
      { key: 'origin', header: 'Origen', cell: this.moduleOriginCell() },
    ],
  );

  protected readonly levelColumns = computed<readonly DataTableColumn<TrainingLevelEntryDto>[]>(
    () => [
      { key: 'level', header: 'Nivel', cell: this.levelCell() },
      { key: 'grantedOn', header: 'Obtenido el', cell: this.grantedOnCell() },
      { key: 'origin', header: 'Origen', cell: this.levelOriginCell() },
    ],
  );

  protected readonly taughtColumns = computed<readonly DataTableColumn<TaughtModuleEntryDto>[]>(
    () => [
      { key: 'module', header: 'Módulo', cell: this.taughtModuleCell() },
      { key: 'delivered', header: 'Sesiones disertadas', cell: this.deliveredCell() },
      { key: 'pending', header: 'Sesiones por disertar', cell: this.pendingCell() },
    ],
  );

  /** Identidad de un módulo disertado. */
  protected readonly trackTaughtModule = (entry: TaughtModuleEntryDto): number => entry.moduleId;

  /** Identidad de un módulo del historial (el mismo módulo puede repetirse por origen o fecha). */
  protected readonly trackModule = (entry: TrainingModuleEntryDto): string =>
    `${entry.moduleId}|${entry.origin}|${entry.approvalDate ?? '-'}`;

  /** Identidad de un nivel del historial. */
  protected readonly trackLevel = (entry: TrainingLevelEntryDto): string => entry.levelCode;

  /** Vuelve a pedir el historial al backend. */
  reload(): void {
    this.history.reload();
  }
}
