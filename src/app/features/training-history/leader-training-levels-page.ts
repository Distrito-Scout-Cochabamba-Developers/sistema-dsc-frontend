import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';
import { catchError, map, of, throwError } from 'rxjs';

import { TRAINING_LEVEL_GRANT_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
import { StateCard } from '@shared/components/state-card';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe, DscDateTimePipe } from '@shared/pipes/dsc-date.pipe';

import { injectCertificateDownload } from './certificate-download';
import { TrainingHistoryService } from './services/training-history.service';
import { TrainingLevelGrantsService } from './services/training-level-grants.service';
import {
  GrantNotFoundError,
  LevelAlreadyWithdrawnError,
  TrainingLeaderNotFoundError,
  trainingHistoryErrorMessage,
  unwrapResourceError,
} from './training-history.errors';
import { toLoadFailure } from './training-history.load-failure';
import {
  WITHDRAWAL_REASON_MAX_LENGTH,
  type LeaderTrainingLevelDto,
} from './training-history.models';

type LevelCell = TemplateRef<DataTableCellContext<LeaderTrainingLevelDto>>;

/** El nivel cambió desde que se cargó la lista: reintentar el retiro no sirve, hay que recargarla. */
function isStaleList(error: unknown): boolean {
  return (
    error instanceof LevelAlreadyWithdrawnError ||
    error instanceof GrantNotFoundError ||
    error instanceof TrainingLeaderNotFoundError
  );
}

/**
 * Niveles otorgados a un dirigente, vigentes y retirados, con quién los registró y cuándo (ruta
 * `/formacion/dirigentes/:personId/niveles`, protegida por `roleGuard`). Solo el
 * Responsable de Formación Distrital y el Coordinador de Adultos en el Escultismo registran y retiran.
 */
@Component({
  selector: 'app-leader-training-levels-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DataTable,
    DscDatePipe,
    DscDateTimePipe,
    NgIcon,
    ReasonDialogComponent,
    RouterLink,
    StateCard,
    StatusBadge,
  ],
  providers: [provideIcons({ lucideDownload })],
  templateUrl: './leader-training-levels-page.html',
})
export class LeaderTrainingLevelsPage {
  private readonly grants = inject(TrainingLevelGrantsService);
  private readonly histories = inject(TrainingHistoryService);
  private readonly auth = inject(AuthSessionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Dirigente cuyos niveles se consultan (parámetro de ruta). */
  readonly personId = input.required<number, unknown>({ transform: numberAttribute });

  private readonly levelsResource = refreshableResource({
    params: () => ({ personId: this.personId() }),
    stream: ({ params }) =>
      Number.isNaN(params.personId)
        ? throwError(() => new TrainingLeaderNotFoundError(new HttpErrorResponse({ status: 404 })))
        : this.grants.listLevels(params.personId),
  });

  // La lista de niveles no trae el nombre del dirigente; sin él, la pantalla sigue siendo útil.
  private readonly leaderResource = refreshableResource({
    params: () => ({ personId: this.personId() }),
    stream: ({ params }) =>
      Number.isNaN(params.personId)
        ? of(null)
        : this.histories.getLeaderHistory(params.personId).pipe(
            map(({ leader }) => leader),
            catchError(() => of(null)),
          ),
  });

  protected readonly leader = computed(() => this.leaderResource.value() ?? null);

  protected readonly levels = computed(() =>
    this.levelsResource.hasValue() ? this.levelsResource.value() : null,
  );

  protected readonly failure = computed(() => {
    const error = this.levelsResource.error();
    return error ? toLoadFailure(unwrapResourceError(error), false) : null;
  });

  protected readonly canManage = computed(() =>
    this.auth.hasAnyRole(...TRAINING_LEVEL_GRANT_ROLES),
  );

  /** Quien solo consulta también necesita las acciones si algún nivel tiene certificado. */
  private readonly hasActions = computed(
    () =>
      this.canManage() ||
      (this.levels() ?? []).some(({ certificateFileId }) => certificateFileId !== null),
  );

  protected readonly certificateDownload = injectCertificateDownload(this.personId);

  protected readonly reasonMaxLength = WITHDRAWAL_REASON_MAX_LENGTH;

  protected readonly withdrawing = signal<LeaderTrainingLevelDto | null>(null);
  protected readonly submitting = signal(false);
  protected readonly withdrawError = signal('');

  private readonly levelCell = viewChild.required<LevelCell>('levelCell');
  private readonly statusCell = viewChild.required<LevelCell>('statusCell');
  private readonly grantedOnCell = viewChild.required<LevelCell>('grantedOnCell');
  private readonly originCell = viewChild.required<LevelCell>('originCell');
  private readonly registrationCell = viewChild.required<LevelCell>('registrationCell');
  private readonly actionsCell = viewChild.required<LevelCell>('actionsCell');

  protected readonly columns = computed<readonly DataTableColumn<LeaderTrainingLevelDto>[]>(() => [
    { key: 'level', header: 'Nivel', cell: this.levelCell() },
    { key: 'status', header: 'Estado', cell: this.statusCell() },
    { key: 'grantedOn', header: 'Obtenido el', cell: this.grantedOnCell() },
    { key: 'origin', header: 'Origen', cell: this.originCell() },
    { key: 'registration', header: 'Registrado', cell: this.registrationCell() },
    ...(this.hasActions()
      ? [{ key: 'actions', header: 'Acciones', cell: this.actionsCell(), unlabeledOnMobile: true }]
      : []),
  ]);

  protected readonly trackById = (level: LeaderTrainingLevelDto): number => level.id;

  protected reload(): void {
    this.levelsResource.reload();
  }

  protected startWithdrawal(level: LeaderTrainingLevelDto): void {
    this.withdrawError.set('');
    this.withdrawing.set(level);
  }

  protected withdraw(reason: string): void {
    const level = this.withdrawing();
    if (!level || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.withdrawError.set('');
    this.grants.withdrawLevel(this.personId(), level.id, reason).subscribe({
      next: () => {
        this.toasts.success(`Se retiró el nivel ${level.levelName}.`);
        this.finishWithdrawal();
      },
      error: (error: unknown) => {
        const message = trainingHistoryErrorMessage(
          error,
          'No se pudo retirar el nivel. Inténtalo de nuevo.',
        );
        if (isStaleList(error) || this.destroyRef.destroyed) {
          this.toasts.error(message);
          this.finishWithdrawal();
          return;
        }
        this.submitting.set(false);
        this.withdrawError.set(message);
      },
    });
  }

  private finishWithdrawal(): void {
    if (this.destroyRef.destroyed) {
      return;
    }
    this.submitting.set(false);
    this.withdrawing.set(null);
    this.reload();
  }
}
