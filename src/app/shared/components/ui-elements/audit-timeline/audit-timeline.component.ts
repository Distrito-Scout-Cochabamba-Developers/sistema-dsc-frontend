import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { DscDateTimePipe } from '@shared/pipes/dsc-date.pipe';

import { EmptyStateComponent } from '../../feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '../../feedback/skeleton/skeleton.component';

/** Evento de la línea de tiempo de auditoría, ya traducido a texto por el padre. */
export interface AuditTimelineEvent {
  /** Identificador estable del evento. */
  readonly id: string | number;
  /** Momento del cambio (ISO 8601 o `Date`). */
  readonly at: string | Date;
  /** Quién hizo el cambio. */
  readonly actor: string;
  /** Qué se hizo o sobre qué recayó el cambio. */
  readonly action: string;
  /** Valor anterior, si aplica. */
  readonly before?: string | null;
  /** Valor nuevo, si aplica. */
  readonly after?: string | null;
  /** Motivo del cambio, si se registró. */
  readonly reason?: string | null;
}

/**
 * Línea de tiempo genérica de cambios: quién, cuándo, acción, antes/después y motivo (presentational).
 *
 * @remarks
 * Vive en `shared` y no conoce el dominio: el padre traduce sus registros a {@link AuditTimelineEvent}.
 * Ordena del más reciente al más antiguo; sin eventos muestra `app-empty-state` y al cargar `app-skeleton`.
 *
 * @example
 * <app-audit-timeline [events]="events()" [loading]="loading()" emptyTitle="Sin correcciones" />
 */
@Component({
  selector: 'app-audit-timeline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DscDateTimePipe, EmptyStateComponent, SkeletonComponent],
  host: { class: 'block' },
  templateUrl: './audit-timeline.component.html',
})
export class AuditTimelineComponent {
  /** Eventos a mostrar; se ordenan del más reciente al más antiguo. */
  readonly events = input.required<readonly AuditTimelineEvent[]>();

  /** Nombre accesible de la lista de eventos. */
  readonly label = input<string>('Historial de cambios');

  /** Muestra el marcador de carga en lugar de los eventos. */
  readonly loading = input<boolean>(false);

  /** Texto accesible del marcador de carga. */
  readonly loadingLabel = input<string>('Cargando historial');

  /** Título del estado vacío. */
  readonly emptyTitle = input<string>('Sin cambios registrados');

  /** Texto opcional del estado vacío. */
  readonly emptyDescription = input<string>();

  protected readonly sortedEvents = computed(() =>
    this.events()
      .map((event) => ({ ...event, at: new Date(event.at).toISOString() }))
      .sort((a, b) => b.at.localeCompare(a.at)),
  );
}
