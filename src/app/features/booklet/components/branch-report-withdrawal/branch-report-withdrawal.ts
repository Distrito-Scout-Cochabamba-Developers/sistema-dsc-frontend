import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import { bookletErrorMessage, isOutdatedBookletError } from '../../booklet.errors';
import type { BookletDto } from '../../booklet.models';
import { SubmissionService } from '../../services/submission.service';

/**
 * Acción del asesor para retirar, con confirmación, su aviso de rama incorrecta.
 *
 * @remarks
 * Emite `changed` cuando el padre debe volver a pedir el cuadernillo; mientras lo hace debe pasar
 * `refreshing` para que no se pueda repetir la acción.
 */
@Component({
  selector: 'app-branch-report-withdrawal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, ErrorNotice],
  host: { class: 'block' },
  template: `
    <app-button
      data-testid="withdraw-branch-report"
      variant="outline"
      [disabled]="busy()"
      (clicked)="confirming.set(true)"
      >Retirar el aviso</app-button
    >
    <app-dialog size="sm" [open]="confirming()" [dismissible]="!withdrawing()" (closed)="close()">
      <h2 dialog-header class="m-0">Retirar el aviso</h2>
      <p class="m-0 text-sm text-dsc-muted">
        <strong class="text-dsc-text">{{ booklet().leader.fullName }}</strong> ya no tendrá que cambiar
        su rama actual (<strong class="text-dsc-text">{{
          booklet().leaderCurrentBranch?.name ?? 'sin rama'
        }}</strong
        >) y podrás hacer el envío.
      </p>
      @if (withdrawError()) {
        <app-error-notice data-testid="withdraw-branch-report-error" class="mt-3">
          {{ withdrawError() }}
        </app-error-notice>
      }
      <app-button
        dialog-footer
        data-testid="withdraw-branch-report-cancel"
        variant="outline"
        [disabled]="withdrawing()"
        (clicked)="close()"
        >Cancelar</app-button
      >
      <app-button
        dialog-footer
        data-testid="withdraw-branch-report-confirm"
        [loading]="withdrawing()"
        [disabled]="busy()"
        (clicked)="withdraw()"
        >Retirar el aviso</app-button
      >
    </app-dialog>
  `,
})
export class BranchReportWithdrawal {
  /** Cuadernillo con el aviso de rama pendiente. */
  readonly booklet = input.required<BookletDto>();

  /** El padre está actualizando el cuadernillo. */
  readonly refreshing = input(false);

  /** El cuadernillo cambió o quedó desactualizado: hay que volver a pedirlo. */
  readonly changed = output<void>();

  private readonly service = inject(SubmissionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly confirming = signal(false);
  protected readonly withdrawing = signal(false);
  protected readonly withdrawError = signal('');
  protected readonly busy = computed(() => this.withdrawing() || this.refreshing());

  protected close(): void {
    if (!this.withdrawing()) {
      this.confirming.set(false);
      this.withdrawError.set('');
    }
  }

  protected withdraw(): void {
    if (this.busy()) {
      return;
    }
    this.withdrawing.set(true);
    this.withdrawError.set('');
    this.service
      .withdrawIncorrectBranch(this.booklet().id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toasts.success('Retiraste el aviso de rama incorrecta.');
          this.finish();
        },
        error: (error: unknown) => {
          const message = bookletErrorMessage(
            error,
            'No se pudo retirar el aviso. Inténtalo de nuevo.',
          );
          if (isOutdatedBookletError(error)) {
            this.toasts.error(message);
            this.finish();
          } else {
            this.withdrawError.set(message);
            this.withdrawing.set(false);
          }
        },
      });
  }

  /** Avisa al padre antes de liberar el botón: `refreshing` toma el relevo sin dejar un hueco. */
  private finish(): void {
    this.confirming.set(false);
    this.changed.emit();
    this.withdrawing.set(false);
  }
}
