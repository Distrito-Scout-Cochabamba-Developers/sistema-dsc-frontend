import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { ButtonComponent } from '../../buttons/button/button.component';

/** Íconos disponibles para {@link EmptyStateComponent}. */
export type EmptyStateIcon = 'inbox' | 'search' | 'calendar' | 'users' | 'clipboard';

const ICON_PATHS: Record<EmptyStateIcon, readonly string[]> = {
  inbox: [
    'M3 13.5h4.5l1.5 3h6l1.5-3H21',
    'M5.25 5.25h13.5L21 13.5v5.25a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.75V13.5z',
  ],
  search: ['M10.5 4.5a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', 'm15 15 5.25 5.25'],
  calendar: [
    'M6.75 3v2.25M17.25 3v2.25',
    'M4.5 6.75A1.5 1.5 0 0 1 6 5.25h12a1.5 1.5 0 0 1 1.5 1.5V19.5A1.5 1.5 0 0 1 18 21H6a1.5 1.5 0 0 1-1.5-1.5z',
    'M4.5 9.75h15',
  ],
  users: [
    'M9 11.25a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5z',
    'M2.25 20.25a6.75 6.75 0 0 1 13.5 0',
    'M15.75 4.5a3 3 0 0 1 0 6M18 14.25a6 6 0 0 1 3.75 6',
  ],
  clipboard: [
    'M9 4.5h6v2.25H9z',
    'M15 5.25h2.25a1.5 1.5 0 0 1 1.5 1.5v12.75a1.5 1.5 0 0 1-1.5 1.5H6.75a1.5 1.5 0 0 1-1.5-1.5V6.75a1.5 1.5 0 0 1 1.5-1.5H9',
    'M8.25 12h7.5M8.25 15.75h4.5',
  ],
};

/**
 * Estado vacío de una vista: ícono, título, texto y acción opcional (presentational).
 *
 * @remarks
 * Vive en `shared`; el padre decide qué hacer cuando se emite `action`.
 *
 * @example
 * <app-empty-state icon="calendar" title="Sin sesiones" description="..." actionLabel="Recargar" (action)="reload()" />
 */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  host: { class: 'block' },
  template: `
    <section
      data-testid="empty-state"
      class="flex flex-col items-center rounded-2xl border border-dashed border-dsc-border bg-dsc-background px-6 py-10 text-center"
    >
      <svg
        data-testid="empty-state-icon"
        [attr.data-icon]="icon()"
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="h-12 w-12 text-dsc-muted"
      >
        @for (d of iconPaths(); track d) {
          <path [attr.d]="d" />
        }
      </svg>
      <h2 data-testid="empty-state-title" class="mt-4 text-lg font-semibold text-dsc-text">{{ title() }}</h2>
      @if (description(); as text) {
        <p data-testid="empty-state-description" class="mt-1 max-w-md text-sm text-dsc-muted">{{ text }}</p>
      }
      @if (actionLabel(); as label) {
        <div data-testid="empty-state-action" class="mt-6">
          <app-button [label]="label" variant="outline" (clicked)="action.emit()" />
        </div>
      }
    </section>
  `,
})
export class EmptyStateComponent {
  /** Título breve del estado vacío. */
  readonly title = input.required<string>();

  /** Texto explicativo opcional bajo el título. */
  readonly description = input<string>();

  /** Ícono decorativo; por defecto `inbox`. */
  readonly icon = input<EmptyStateIcon>('inbox');

  /** Etiqueta de la acción; si se omite, no se muestra el botón. */
  readonly actionLabel = input<string>();

  /** Se emite al pulsar la acción. */
  readonly action = output<void>();

  protected readonly iconPaths = computed(() => ICON_PATHS[this.icon()]);
}
