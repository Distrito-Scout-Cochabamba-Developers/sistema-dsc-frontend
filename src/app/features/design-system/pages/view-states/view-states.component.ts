import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { StateCard } from '@shared/components/state-card';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';

/**
 * Página del design system con los estados de vista: tarjetas de estado,
 * estado vacío y skeleton de carga.
 */
@Component({
  selector: 'app-view-states',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StateCard, EmptyStateComponent, SkeletonComponent],
  templateUrl: './view-states.component.html',
})
export class ViewStatesComponent {
  readonly emptyActions = signal(0);
}
