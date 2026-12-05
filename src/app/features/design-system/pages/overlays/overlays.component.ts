import { ChangeDetectionStrategy, Component, signal } from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CardComponent } from '@shared/components/ui-elements/card/card.component';
import { DialogComponent, type DialogSize } from '@shared/components/overlays/dialog/dialog';

/**
 * Página del design system con los componentes superpuestos (diálogos modales).
 */
@Component({
  selector: 'app-overlays',
  imports: [ButtonComponent, CardComponent, DialogComponent],
  templateUrl: './overlays.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OverlaysComponent {
  readonly sizes: readonly DialogSize[] = ['sm', 'md', 'lg'];
  readonly openSize = signal<DialogSize | null>(null);
  readonly busyOpen = signal(false);
}
