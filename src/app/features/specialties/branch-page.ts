import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';

import { restoreScrollWhen } from '@core/utils/restore-scroll';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { StateCard } from '@shared/components/state-card';

import { BackLink } from './components/back-link/back-link';
import { BRANCH_THEME } from './components/branch-theme';
import { SpecialtyGallery } from './components/specialty-gallery/specialty-gallery';
import {
  SpecialtyCatalog,
  emblemUrl,
  findBranch,
  listSpecialties,
} from './services/specialty-catalog';

/**
 * Galería pública de una rama (`/especialidades/:rama`).
 *
 * @remarks
 * Una rama desconocida o sin fichas se presenta como no encontrada, nunca con datos de otra.
 */
@Component({
  selector: 'app-branch-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, EmptyStateComponent, SkeletonComponent, SpecialtyGallery, StateCard],
  host: { class: 'mx-auto block w-full max-w-6xl px-4 py-6 md:px-8 md:py-10' },
  template: `
    @if (catalog.isLoading()) {
      <app-skeleton [lines]="8" label="Cargando las especialidades" />
    } @else if (catalog.error()) {
      <app-empty-state
        data-testid="branch-error"
        title="No pudimos abrir las especialidades"
        description="Revisa tu conexión a internet y vuelve a intentarlo."
        actionLabel="Volver a intentar"
        (action)="catalog.reload()"
      />
    } @else if (view(); as found) {
      <div class="flex flex-col gap-6 md:gap-8">
        <div class="flex flex-col gap-2">
          <app-back-link to="/especialidades">Cambiar de rama</app-back-link>
          <header
            class="flex items-center gap-4 rounded-2xl px-5 py-4 md:gap-6 md:px-8 md:py-6"
            [class]="found.theme"
          >
            <img class="size-16 shrink-0 object-contain md:size-24" [src]="found.emblem" alt="" />
            <div class="min-w-0">
              <h1
                class="m-0 text-headline-lg font-bold tracking-tight text-balance md:text-headline-lg-desktop"
              >
                Especialidades de {{ found.name }}
              </h1>
              <p data-testid="branch-count" class="mt-1 mb-0 text-body">
                {{ found.specialties.length }}
                {{ found.specialties.length === 1 ? 'insignia' : 'insignias' }}
              </p>
            </div>
          </header>
        </div>
        <app-specialty-gallery [specialties]="found.specialties" />
      </div>
    } @else {
      <app-state-card
        data-testid="branch-not-found"
        variant="info"
        title="No encontramos esta rama"
        ctaLabel="Elegir una rama"
        ctaLink="/especialidades"
      >
        Revisa que el enlace esté completo.
      </app-state-card>
    }
  `,
})
export class BranchPage {
  private readonly specialtyCatalog = inject(SpecialtyCatalog);

  /** Segmento de rama de la URL. */
  readonly rama = input.required<string>();

  private readonly branch = computed(() => findBranch(this.rama()));

  protected readonly catalog = resource({
    params: () => this.branch()?.code,
    loader: ({ params }) => this.specialtyCatalog.loadBranch(params),
  });

  protected readonly view = computed(() => {
    const branch = this.branch();
    if (!branch || !this.catalog.hasValue()) return undefined;
    const specialties = listSpecialties(this.catalog.value());
    if (specialties.length === 0) return undefined;
    return {
      name: branch.name,
      theme: BRANCH_THEME[branch.code],
      emblem: emblemUrl(branch),
      specialties,
    };
  });

  constructor() {
    restoreScrollWhen(() => this.view() !== undefined);
  }
}
