import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideClock, lucideMapPin } from '@ng-icons/lucide';

import { BadgeComponent } from '@shared/components/ui-elements/badge/badge.component';

import type { HomeSession } from '../../home.models';

/** Lista breve de programaciones con su fecha, lugar y cupo (presentational). */
@Component({
  selector: 'app-upcoming-modules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, DatePipe, NgIcon],
  providers: [provideIcons({ lucideClock, lucideMapPin })],
  host: { class: 'block' },
  template: `
    <ul class="m-0 list-none divide-y divide-dsc-border p-0">
      @for (session of sessions(); track session.id) {
        <li data-testid="upcoming-module" [attr.data-session-id]="session.id" class="py-3">
          <div class="flex items-start justify-between gap-3">
            <p class="m-0 min-w-0 text-sm font-semibold break-words text-dsc-text">
              {{ session.moduleName }}
            </p>
            @if (session.isEnrolled) {
              <app-badge class="shrink-0" size="sm" variant="solid">Inscrito</app-badge>
            } @else if (session.status === 'FULL') {
              <app-badge class="shrink-0" size="sm" color="warning">Cupo lleno</app-badge>
            } @else {
              <app-badge class="shrink-0" size="sm" color="success">Disponible</app-badge>
            }
          </div>
          <div
            class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dsc-muted tabular-nums"
          >
            <span class="inline-flex items-center gap-1">
              <ng-icon name="lucideClock" size="13" aria-hidden="true" />
              {{ session.startsAt | date: 'dd/MM/yyyy HH:mm' : '-0400' }}
            </span>
            @if (session.location) {
              <span class="inline-flex min-w-0 items-center gap-1 break-words">
                <ng-icon name="lucideMapPin" size="13" aria-hidden="true" />
                {{ session.location }}
              </span>
            }
          </div>
        </li>
      }
    </ul>
  `,
})
export class UpcomingModules {
  /** Programaciones a mostrar, ya ordenadas. */
  readonly sessions = input.required<readonly HomeSession[]>();
}
