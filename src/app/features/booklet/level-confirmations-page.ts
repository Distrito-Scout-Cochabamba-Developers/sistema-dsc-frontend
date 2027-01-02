import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  RadioGroupComponent,
  type RadioOption,
} from '@shared/components/form-controls/radio-group/radio-group.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import {
  bookletErrorMessage,
  isBookletConflictError,
  isBookletForbiddenError,
  isBookletNotFoundError,
} from './booklet.errors';
import type {
  ConfirmLevelsResponseDto,
  LevelConfirmationDecision,
  LevelConfirmationDecisionInput,
  PendingLevelConfirmationDto,
} from './booklet.models';
import { ModuleCheckSummary } from './components/module-check-summary/module-check-summary';
import { BookletService } from './services/booklet.service';

type ConfirmationCell = TemplateRef<DataTableCellContext<PendingLevelConfirmationDto>>;

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

const DECISION_OPTIONS: readonly RadioOption[] = [
  { value: 'CONFIRM', label: 'Confirmar' },
  { value: 'NOT_YET', label: 'Todavía no' },
];

function toLoadFailure(error: unknown): LoadFailure {
  return isBookletForbiddenError(error)
    ? {
        title: 'No tienes permiso para confirmar niveles',
        message: 'Esta pantalla está reservada para el Responsable de Formación Distrital.',
        variant: 'info',
        retryable: false,
      }
    : {
        title: 'No se pudieron cargar las confirmaciones pendientes',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

function formatSuccessToast(response: ConfirmLevelsResponseDto): string {
  const confirmed = response.confirmedBookletIds.length;
  const pending = response.pendingBookletIds.length;
  const confirmedPart =
    confirmed === 1 ? 'Se confirmó 1 nivel.' : `Se confirmaron ${confirmed} niveles.`;
  if (pending === 0) {
    return confirmedPart;
  }
  const pendingPart =
    pending === 1
      ? ' Queda 1 cuadernillo pendiente.'
      : ` Quedan ${pending} cuadernillos pendientes.`;
  return `${confirmedPart}${pendingPart}`;
}

/**
 * Confirmación de nivel por lotes (`/formacion/confirmacion-niveles`) para el Responsable de
 * Formación Distrital: muestra los cuadernillos con tercer envío aprobado, permite elegir
 * «Confirmar» o «Todavía no» por fila (por defecto «Todavía no»), resume los confirmados en un
 * diálogo antes de enviar y recarga la lista al terminar o ante un conflicto 409.
 */
@Component({
  selector: 'app-level-confirmations-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BadgeComponent,
    ButtonComponent,
    DataTable,
    DialogComponent,
    DscDatePipe,
    EmptyStateComponent,
    ErrorNotice,
    ModuleCheckSummary,
    RadioGroupComponent,
    SkeletonComponent,
    StateCard,
  ],
  templateUrl: './level-confirmations-page.html',
})
export class LevelConfirmationsPage {
  private readonly service = inject(BookletService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly leaderCell = viewChild.required<ConfirmationCell>('leaderCell');
  private readonly levelCell = viewChild.required<ConfirmationCell>('levelCell');
  private readonly branchCell = viewChild.required<ConfirmationCell>('branchCell');
  private readonly scoutGroupCell = viewChild.required<ConfirmationCell>('scoutGroupCell');
  private readonly advisorCell = viewChild.required<ConfirmationCell>('advisorCell');
  private readonly approvedAtCell = viewChild.required<ConfirmationCell>('approvedAtCell');
  private readonly moduleCheckCell = viewChild.required<ConfirmationCell>('moduleCheckCell');
  private readonly decisionCell = viewChild.required<ConfirmationCell>('decisionCell');

  protected readonly decisionOptions = DECISION_OPTIONS;

  protected readonly resource = refreshableResource({
    stream: () => this.service.getPendingLevelConfirmations(),
  });

  /** Lista cargada; se conserva durante una recarga. */
  protected readonly loadedItems = computed<readonly PendingLevelConfirmationDto[] | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly pending = computed<readonly PendingLevelConfirmationDto[]>(
    () => this.loadedItems() ?? [],
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  /**
   * Elección vigente por cuadernillo; todas las filas nuevas inician en `NOT_YET`.
   * En recargas pasivas conserva las elecciones de los cuadernillos que siguen pendientes.
   */
  private readonly decisions = linkedSignal<
    readonly PendingLevelConfirmationDto[],
    ReadonlyMap<number, LevelConfirmationDecision>
  >({
    source: () => this.pending(),
    computation: (rows, previous) => {
      const next = new Map<number, LevelConfirmationDecision>();
      const prev = previous?.value;
      for (const row of rows) {
        next.set(row.bookletId, prev?.get(row.bookletId) ?? 'NOT_YET');
      }
      return next;
    },
  });

  /** Controla la apertura del diálogo que resume los niveles por confirmar. */
  protected readonly confirmDialogOpen = signal(false);

  /** Error recuperable del último envío; se muestra en el diálogo, que deja inertes los toasts. */
  protected readonly submitError = signal<string | null>(null);

  /** Petición de confirmación en curso; bloquea doble envío y edición. */
  protected readonly submitting = signal(false);

  /** Cuadernillos elegidos para confirmar en el lote actual. */
  protected readonly confirmedItems = computed<readonly PendingLevelConfirmationDto[]>(() => {
    const map = this.decisions();
    return this.pending().filter((item) => map.get(item.bookletId) === 'CONFIRM');
  });

  /** Cuadernillos que quedarán pendientes en «Todavía no». */
  protected readonly pendingItems = computed<readonly PendingLevelConfirmationDto[]>(() => {
    const map = this.decisions();
    return this.pending().filter((item) => map.get(item.bookletId) !== 'CONFIRM');
  });

  protected readonly columns = computed<readonly DataTableColumn<PendingLevelConfirmationDto>[]>(
    () => [
      { key: 'leader', header: 'Dirigente', cell: this.leaderCell() },
      { key: 'level', header: 'Nivel', cell: this.levelCell() },
      { key: 'branch', header: 'Rama', cell: this.branchCell() },
      { key: 'scoutGroup', header: 'Grupo Scout', cell: this.scoutGroupCell() },
      { key: 'advisor', header: 'Asesor Personal de Formación', cell: this.advisorCell() },
      { key: 'approvedAt', header: 'Fecha de aprobación', cell: this.approvedAtCell() },
      { key: 'moduleCheck', header: 'Cotejo', cell: this.moduleCheckCell() },
      { key: 'decision', header: 'Decisión', cell: this.decisionCell(), pinned: true },
    ],
  );

  protected readonly trackItem = (row: PendingLevelConfirmationDto): number => row.bookletId;

  /** Devuelve la decisión elegida para un cuadernillo (`NOT_YET` por defecto). */
  protected decisionOf(bookletId: number): LevelConfirmationDecision {
    return this.decisions().get(bookletId) ?? 'NOT_YET';
  }

  /** Actualiza la decisión de una fila si no hay un envío en curso. */
  protected setDecision(bookletId: number, rawValue: string): void {
    if (this.submitting() || (rawValue !== 'CONFIRM' && rawValue !== 'NOT_YET')) {
      return;
    }
    this.decisions.update((current) => {
      const next = new Map(current);
      next.set(bookletId, rawValue);
      return next;
    });
  }

  /** Recarga la lista de cuadernillos pendientes desde la API. */
  protected reload(): void {
    this.resource.reload();
  }

  /** Abre el diálogo de resumen cuando hay al menos un cuadernillo marcado para confirmar. */
  protected openConfirmDialog(): void {
    if (this.submitting() || this.confirmedItems().length === 0) {
      return;
    }
    this.confirmDialogOpen.set(true);
  }

  /** Cierra el diálogo de resumen si no hay una petición en curso. */
  protected closeConfirmDialog(): void {
    if (!this.submitting()) {
      this.submitError.set(null);
      this.confirmDialogOpen.set(false);
    }
  }

  /** Envía el lote completo de decisiones y recarga los pendientes al terminar o ante 409. */
  protected submitConfirmations(): void {
    if (this.submitting() || this.confirmedItems().length === 0) {
      return;
    }
    const decisions: LevelConfirmationDecisionInput[] = this.pending().map((item) => ({
      bookletId: item.bookletId,
      decision: this.decisionOf(item.bookletId),
    }));
    this.submitError.set(null);
    this.submitting.set(true);
    this.service
      .confirmLevels({ decisions })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.submitting.set(false);
          this.confirmDialogOpen.set(false);
          this.resetDecisions();
          this.toasts.success(formatSuccessToast(response));
          this.reload();
        },
        error: (error: unknown) => {
          this.submitting.set(false);
          const stale =
            isBookletConflictError(error) ||
            isBookletForbiddenError(error) ||
            isBookletNotFoundError(error);
          if (!stale) {
            this.submitError.set(
              bookletErrorMessage(
                error,
                'No se pudieron confirmar los niveles. Inténtalo de nuevo.',
              ),
            );
            return;
          }
          this.toasts.error(
            bookletErrorMessage(
              error,
              'Al menos un cuadernillo ya fue confirmado o cambió de estado. Actualizamos la lista.',
            ),
          );
          this.confirmDialogOpen.set(false);
          this.resetDecisions();
          this.reload();
        },
      });
  }

  private resetDecisions(): void {
    this.decisions.set(new Map(this.pending().map((item) => [item.bookletId, 'NOT_YET'])));
  }
}
