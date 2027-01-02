import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  TemplateRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { onSameUrlNavigation } from '@core/utils/refreshable-resource';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import {
  BranchRecordDialog,
  type BranchRecordDialogMode,
  type BranchRecordSaved,
} from './components/branch-record-dialog/branch-record-dialog';
import { branchHistoryErrorMessage } from './branch-history.errors';
import type { BranchHistoryDto, BranchRecordDto } from './branch-history.models';
import { BranchHistoryService } from './services/branch-history.service';

const SUCCESS_MESSAGES: Record<BranchRecordDialogMode, string> = {
  create: 'Registro agregado.',
  edit: 'Registro actualizado.',
  close: 'Registro cerrado. Si cambiaste de rama, agrega el nuevo registro.',
};

type RecordCell = TemplateRef<DataTableCellContext<BranchRecordDto>>;

/** Solicitud de apertura del diálogo de registro (#212). */
export interface BranchRecordDialogRequest {
  /** Acción a realizar. */
  readonly mode: BranchRecordDialogMode;
  /** Registro a corregir o cerrar; ausente al crear. */
  readonly record?: BranchRecordDto;
}

/**
 * Pantalla "Mi historial de rama" del perfil: registros de rama del dirigente autenticado
 * y su rama actual destacada.
 *
 * @remarks
 * Alta, corrección y cierre se delegan al diálogo de registro (#212) vía `openDialog`;
 * al guardar, `onDialogClosed(true)` recarga la lista.
 */
@Component({
  selector: 'app-branch-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BranchRecordDialog,
    ButtonComponent,
    DataTable,
    DscDatePipe,
    EmptyStateComponent,
    SkeletonComponent,
    StatusBadge,
  ],
  templateUrl: './branch-history-page.html',
})
export class BranchHistoryPage implements OnInit {
  private readonly service = inject(BranchHistoryService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly groupCell = viewChild.required<RecordCell>('groupCell');
  private readonly startCell = viewChild.required<RecordCell>('startCell');
  private readonly endCell = viewChild.required<RecordCell>('endCell');
  private readonly statusCell = viewChild.required<RecordCell>('statusCell');
  private readonly actionsCell = viewChild.required<RecordCell>('actionsCell');

  protected readonly columns = computed<readonly DataTableColumn<BranchRecordDto>[]>(() => [
    { key: 'scoutGroupName', header: 'Grupo scout', cell: this.groupCell() },
    { key: 'branchName', header: 'Rama' },
    { key: 'positionName', header: 'Cargo' },
    { key: 'startDate', header: 'Inicio', cell: this.startCell() },
    { key: 'endDate', header: 'Fin', cell: this.endCell() },
    { key: 'status', header: 'Estado', cell: this.statusCell() },
    {
      key: 'actions',
      header: 'Acciones',
      cell: this.actionsCell(),
      align: 'end',
      pinned: true,
      unlabeledOnMobile: true,
    },
  ]);

  /** Historial cargado; `null` hasta la primera respuesta. */
  protected readonly history = signal<BranchHistoryDto | null>(null);

  /** Indica si hay una carga en curso. */
  protected readonly loading = signal(false);

  /** Mensaje del último error de carga. */
  protected readonly errorMessage = signal<string | null>(null);

  /** Solicitud abierta del diálogo de registro; `null` si está cerrado. */
  readonly dialogRequest = signal<BranchRecordDialogRequest | null>(null);

  /** Registros del historial. */
  protected readonly records = computed(() => this.history()?.records ?? []);

  /** Rama del registro principal vigente. */
  protected readonly currentBranch = computed(() => this.history()?.currentBranch ?? null);

  constructor() {
    onSameUrlNavigation(() => this.reload());
  }

  ngOnInit(): void {
    this.reload();
  }

  /** Vuelve a pedir el historial al backend. */
  reload(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.service
      .getMyHistory()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (history) => {
          this.history.set(history);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            branchHistoryErrorMessage(error, 'No se pudo cargar tu historial de rama.'),
          );
          this.loading.set(false);
        },
      });
  }

  /**
   * Abre el diálogo de registro (#212).
   *
   * @param mode - Alta, corrección o cierre.
   * @param record - Registro a corregir o cerrar.
   */
  openDialog(mode: BranchRecordDialogMode, record?: BranchRecordDto): void {
    this.dialogRequest.set(record ? { mode, record } : { mode });
  }

  /**
   * Publica el aviso de éxito de la acción guardada y recarga la lista.
   *
   * @param saved - Acción y registro confirmados por la API.
   */
  protected onRecordSaved(saved: BranchRecordSaved): void {
    this.toasts.success(SUCCESS_MESSAGES[saved.mode]);
    this.onDialogClosed(true);
  }

  /**
   * Cierra el diálogo de registro y recarga la lista si se guardó un cambio.
   *
   * @param saved - `true` si el diálogo persistió un cambio.
   */
  onDialogClosed(saved: boolean): void {
    this.dialogRequest.set(null);
    if (saved) {
      this.reload();
    }
  }

  /** Indica si el registro define la rama actual (principal y vigente). */
  protected readonly isCurrentPrimary = (record: BranchRecordDto): boolean =>
    record.isCurrent && record.isPrimary;

  protected readonly trackRecord = (record: BranchRecordDto): number => record.id;
}
