import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
  viewChild,
} from '@angular/core';

import { restoreScrollWhen } from '@core/utils/restore-scroll';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { StateCard } from '@shared/components/state-card';

import { BackLink } from './components/back-link/back-link';
import { BRANCH_THEME } from './components/branch-theme';
import { CategoryFilter } from './components/category-filter/category-filter';
import { SpecialtyGallery } from './components/specialty-gallery/specialty-gallery';
import { SpecialtySearch } from './components/specialty-search/specialty-search';
import { SurpriseMe } from './components/surprise-me/surprise-me';
import { GalleryFilterState, buildGallery } from './services/gallery-filters';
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
  imports: [
    BackLink,
    CategoryFilter,
    EmptyStateComponent,
    SkeletonComponent,
    SpecialtyGallery,
    SpecialtySearch,
    StateCard,
    SurpriseMe,
  ],
  providers: [GalleryFilterState],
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
          <div class="flex flex-wrap items-center justify-between gap-2">
            <app-back-link to="/especialidades">Cambiar de rama</app-back-link>
            <app-surprise-me [specialties]="found.specialties" />
          </div>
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
                {{ found.count }} {{ found.count === 1 ? 'insignia' : 'insignias' }}
              </p>
            </div>
          </header>
        </div>
        <app-category-filter
          [categories]="found.gallery.categories"
          [selected]="found.gallery.category"
          (selectedChange)="filterState.update({ category: $event })"
        />
        <div class="flex flex-col gap-4 pointer-coarse:min-h-svh">
          <app-specialty-search
            [query]="filterState.filters().search ?? ''"
            (queryChange)="filterState.update({ search: $event })"
          />
          <p
            data-testid="search-status"
            role="status"
            class="m-0 text-sm text-dsc-muted"
            [class.sr-only]="!found.status || found.matches === 0"
          >
            {{ found.status }}
          </p>
          @if (found.matches > 0) {
            <app-specialty-gallery [groups]="found.gallery.groups" />
          } @else {
            <app-empty-state
              data-testid="search-empty"
              icon="search"
              [title]="'No encontramos «' + found.gallery.search + '»'"
              [description]="found.emptyHint"
              actionLabel="Borrar la búsqueda"
              (action)="clearSearch()"
            />
          }
        </div>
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
  protected readonly filterState = inject(GalleryFilterState);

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
    const catalog = this.catalog.value();
    const specialties = listSpecialties(catalog);
    const count = specialties.length;
    if (count === 0) return undefined;
    const gallery = buildGallery(catalog, this.filterState.filters());
    const matches = gallery.groups.reduce((total, group) => total + group.specialties.length, 0);
    const category = gallery.categories.find(({ id }) => id === gallery.category);
    const scope = [branch.name, category?.name].filter(Boolean).join(' · ');
    return {
      name: branch.name,
      theme: BRANCH_THEME[branch.code],
      emblem: emblemUrl(branch),
      count,
      specialties,
      gallery,
      matches,
      status: gallery.search
        ? `${matches} ${matches === 1 ? 'insignia encontrada' : 'insignias encontradas'}`
        : '',
      emptyHint: `Buscaste en ${scope}. Prueba con otra palabra.`,
    };
  });

  private readonly search = viewChild(SpecialtySearch);

  constructor() {
    restoreScrollWhen(() => this.view() !== undefined);
  }

  protected clearSearch(): void {
    this.filterState.update({ search: null });
    this.search()?.focus();
  }
}
