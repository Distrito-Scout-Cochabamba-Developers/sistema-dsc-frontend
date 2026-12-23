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

import { REVIEW_COMMISSION_MANAGER_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';
import { isRetryableHttpError, problemDetailMessage } from '@core/utils/http-error.utils';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
import { StateCard } from '@shared/components/state-card';
import {
  DataTable,
  type DataTableCellContext,
  type DataTableColumn,
} from '@shared/components/ui-elements/data-table/data-table';
import { StatusBadge } from '@shared/components/ui-elements/status-badge/status-badge';
import { DscDatePipe } from '@shared/pipes/dsc-date.pipe';

import { MemberInvite } from './components/member-invite/member-invite';
import {
  effectiveStatus,
  type MembershipChangeDto,
  type MembershipDto,
  type MembershipStatus,
} from './review-commission.models';
import { ReviewCommissionService } from './services/review-commission.service';

/** Fila de las tablas de miembros y de invitaciones. */
interface MembershipRow {
  readonly membership: MembershipDto;
  readonly fullName: string;
  readonly status: MembershipStatus;
  /** Quién envió la invitación. */
  readonly invitedBy: string;
  /** Respuesta, vencimiento o baja; `null` mientras solo exista la invitación. */
  readonly outcome: MembershipChangeDto | null;
}

type RowTemplate = TemplateRef<DataTableCellContext<MembershipRow>>;

function toRow(membership: MembershipDto): MembershipRow {
  const [invitation, ...later] = membership.changes;
  return {
    membership,
    fullName: membership.person.fullName,
    status: effectiveStatus(membership),
    invitedBy: invitation?.changedBy?.fullName ?? '',
    outcome: later.at(-1) ?? null,
  };
}

/** Pendientes primero; dentro de cada grupo, la invitación más reciente antes. */
function byPendingThenNewest(a: MembershipRow, b: MembershipRow): number {
  return (
    Number(b.status === 'PENDING') - Number(a.status === 'PENDING') ||
    Date.parse(b.membership.invitedAt) - Date.parse(a.membership.invitedAt)
  );
}

/**
 * Comisión Revisora: miembros e invitaciones con su estado. El Responsable de Formación Distrital
 * invita y da de baja; el Coordinador de Adultos en el Escultismo solo consulta.
 */
@Component({
  selector: 'app-review-commission-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    DataTable,
    DscDatePipe,
    MemberInvite,
    ReasonDialogComponent,
    SkeletonComponent,
    StateCard,
    StatusBadge,
  ],
  templateUrl: './review-commission-page.html',
})
export class ReviewCommissionPage {
  private readonly service = inject(ReviewCommissionService);
  private readonly auth = inject(AuthSessionService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly statusCell = viewChild.required<RowTemplate>('statusCell');
  private readonly invitedCell = viewChild.required<RowTemplate>('invitedCell');
  private readonly expiresCell = viewChild.required<RowTemplate>('expiresCell');
  private readonly outcomeCell = viewChild.required<RowTemplate>('outcomeCell');
  private readonly actionsCell = viewChild.required<RowTemplate>('actionsCell');

  protected readonly resource = refreshableResource({ stream: () => this.service.getMembers() });

  /** Miembro que se está dando de baja. */
  protected readonly removing = signal<MembershipRow | null>(null);
  protected readonly submitting = signal(false);
  protected readonly removeError = signal('');

  protected readonly canManage = computed(() =>
    this.auth.hasAnyRole(...REVIEW_COMMISSION_MANAGER_ROLES),
  );

  /** Miembros e invitaciones; se conservan durante una recarga. */
  protected readonly memberships = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly loadError = computed(() => {
    const error = this.resource.error();
    return error ? problemDetailMessage(error, 'Revisa tu conexión e inténtalo de nuevo.') : '';
  });

  private readonly rows = computed(() => (this.memberships() ?? []).map(toRow));

  protected readonly members = computed(() =>
    this.rows()
      .filter(({ status }) => status === 'ACCEPTED')
      .sort((a, b) => a.fullName.localeCompare(b.fullName, 'es')),
  );

  protected readonly invitations = computed(() =>
    this.rows()
      .filter(({ status }) => status !== 'ACCEPTED')
      .sort(byPendingThenNewest),
  );

  protected readonly memberColumns = computed<readonly DataTableColumn<MembershipRow>[]>(() => [
    { key: 'fullName', header: 'Dirigente' },
    { key: 'invited', header: 'Invitación', cell: this.invitedCell() },
    { key: 'outcome', header: 'Aceptó', cell: this.outcomeCell() },
    ...(this.canManage()
      ? [{ key: 'actions', header: 'Acciones', cell: this.actionsCell(), align: 'end' as const }]
      : []),
  ]);

  protected readonly invitationColumns = computed<readonly DataTableColumn<MembershipRow>[]>(() => [
    { key: 'fullName', header: 'Dirigente' },
    { key: 'status', header: 'Estado', cell: this.statusCell() },
    { key: 'invited', header: 'Invitación', cell: this.invitedCell() },
    { key: 'expires', header: 'Plazo para responder', cell: this.expiresCell() },
    { key: 'outcome', header: 'Respuesta o baja', cell: this.outcomeCell() },
  ]);

  protected readonly trackById = (row: MembershipRow): number => row.membership.id;

  /** Vuelve a pedir la lista. */
  protected reload(): void {
    this.resource.reload();
  }

  protected startRemoval(row: MembershipRow): void {
    this.removeError.set('');
    this.removing.set(row);
  }

  protected remove(reason: string): void {
    const row = this.removing();
    if (!row || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.removeError.set('');
    this.service
      .remove(row.membership.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toasts.success(`${row.fullName} ya no es miembro de la Comisión Revisora.`);
          this.finishRemoval();
        },
        error: (error: unknown) => {
          const message = problemDetailMessage(error, 'No se pudo dar de baja. Inténtalo de nuevo.');
          if (isRetryableHttpError(error)) {
            this.submitting.set(false);
            this.removeError.set(message);
            return;
          }
          this.toasts.error(message);
          this.finishRemoval();
        },
      });
  }

  private finishRemoval(): void {
    this.submitting.set(false);
    this.removing.set(null);
    this.reload();
  }
}
