import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';

import type { CalendarCodeNameApiDto } from '../training-calendar.models';

/**
 * Líneas de formación de un módulo por su código, una insignia por línea (presentational).
 *
 * @remarks
 * El nombre completo queda como ayuda al señalar y para lectores de pantalla.
 */
@Component({
  selector: 'app-training-calendar-lines',
  imports: [BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul role="list" aria-label="Líneas de formación" class="m-0 flex list-none flex-wrap gap-1.5 p-0">
      @for (line of lines(); track line.code) {
        <li data-testid="session-line" class="flex" [attr.title]="line.name || null">
          <app-badge size="sm" [pill]="false" color="primary"
            ><span data-testid="session-line-code">{{ line.code }}</span
            >@if (line.name) {<span class="sr-only">, {{ line.name }}</span>}</app-badge
          >
        </li>
      }
    </ul>
  `,
})
export class TrainingCalendarLines {
  /** Líneas de formación, en el orden de la API. */
  readonly lines = input.required<readonly CalendarCodeNameApiDto[]>();
}
