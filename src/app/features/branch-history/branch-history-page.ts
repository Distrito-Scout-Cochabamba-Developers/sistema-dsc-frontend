import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { problemDetailMessage } from '@core/utils/http-error.utils';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';

import {
  BranchRecordDialog,
  type BranchRecordDialogMode,
  type BranchRecordSaved,
} from './components/branch-record-dialog/branch-record-dialog';
import { BranchHistoryError } from './branch-history.errors';
import type { BranchHistoryDto, BranchRecordDto } from './branch-history.models';
import { BranchHistoryService } from './services/branch-history.service';

export type { BranchRecordDialogMode };

const SUCCESS_MESSAGES: Record<BranchRecordDialogMode, string> = {
  create: 'Registro agregado.',
  edit: 'Registro actualizado.',
  close: 'Registro cerrado. Si cambiaste de rama, agrega el nuevo registro.',
};

/** Solicitud de apertura del diálogo de registro (#212). */
export interface BranchRecordDialogRequest {
  /** Acción a realizar. */
  readonly mode: BranchRecordDialogMode;
  /** Registro a corregir o cerrar; ausente al crear. */
  readonly record?: BranchRecordDto;
}

// TODO(#190): migrar a la utilidad/pipe de fecha compartida.
/**
 * Formatea una fecha ISO `yyyy-MM-dd` como `dd/MM/yyyy` sin pasar por `Date`,
 * para no desplazarla por zona horaria.
 *
 * @param isoDate - Fecha `yyyy-MM-dd`.
 * @returns La fecha en formato `dd/MM/yyyy`.
 */
export function formatIsoDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

/**
 * Pantalla "Mi historial" del perfil: registros de rama del dirigente autenticado
 * y su rama actual destacada.
 *
 * @remarks
 * Alta, corrección y cierre se delegan al diálogo de registro (#212) vía `openDialog`;
 * al guardar, `onDialogClosed(true)` recarga la lista.
 */
@Component({
  selector: 'app-branch-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, BadgeComponent, BranchRecordDialog, CardComponent],
  templateUrl: './branch-history-page.html',
})
export class BranchHistoryPage implements OnInit {
  private readonly service = inject(BranchHistoryService);
  private readonly destroyRef = inject(DestroyRef);

  /** Historial cargado; `null` hasta la primera respuesta. */
  protected readonly history = signal<BranchHistoryDto | null>(null);

  /** Indica si hay una carga en curso. */
  protected readonly loading = signal(false);

  /** Mensaje del último error de carga. */
  protected readonly errorMessage = signal<string | null>(null);

  // TODO(#182): reemplazar el banner por un toast.
  /** Aviso de éxito de la última acción del diálogo de registro. */
  protected readonly successMessage = signal<string | null>(null);

  /** Solicitud abierta del diálogo de registro; `null` si está cerrado. */
  readonly dialogRequest = signal<BranchRecordDialogRequest | null>(null);

  /** Registros del historial. */
  protected readonly records = computed(() => this.history()?.records ?? []);

  /** Rama del registro principal vigente. */
  protected readonly currentBranch = computed(() => this.history()?.currentBranch ?? null);

  protected readonly formatIsoDate = formatIsoDate;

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
            error instanceof BranchHistoryError
              ? error.message
              : problemDetailMessage(error, 'No se pudo cargar tu historial de rama.'),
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
   * Muestra el aviso de éxito de la acción guardada y recarga la lista.
   *
   * @param saved - Acción y registro confirmados por la API.
   */
  protected onRecordSaved(saved: BranchRecordSaved): void {
    this.successMessage.set(SUCCESS_MESSAGES[saved.mode]);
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
  protected isCurrentPrimary(record: BranchRecordDto): boolean {
    return record.isCurrent && record.isPrimary;
  }
}
