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
import { ProgressFilter } from './components/progress-filter/progress-filter';
import { SpecialtyGallery } from './components/specialty-gallery/specialty-gallery';
import { SpecialtySearch } from './components/specialty-search/specialty-search';
import { SurpriseMe } from './components/surprise-me/surprise-me';
import { type Gallery, buildGallery } from './services/gallery-filters';
import { GalleryFiltersService } from './services/gallery-filters.service';
import {
  SpecialtyCatalogService,
  emblemUrl,
  findBranch,
  listSpecialties,
} from './services/specialty-catalog.service';
import { PROGRESS_LABELS, SpecialtyProgressService } from './services/specialty-progress.service';
import type { Specialty } from './specialty.models';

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
    ProgressFilter,
    SkeletonComponent,
    SpecialtyGallery,
    SpecialtySearch,
    StateCard,
    SurpriseMe,
  ],
  providers: [GalleryFiltersService],
  host: { class: 'mx-auto block w-full max-w-6xl px-4 py-6 md:px-8 md:py-10' },
  templateUrl: './branch-page.html',
})
export class BranchPage {
  private readonly specialtyCatalog = inject(SpecialtyCatalogService);
  private readonly progress = inject(SpecialtyProgressService);
  protected readonly filterState = inject(GalleryFiltersService);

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
    const filters = this.filterState.filters();
    const stateOf = (specialty: Specialty) => this.progress.summary(specialty).state;
    const gallery = buildGallery(catalog, filters, stateOf);
    const matches = countMatches(gallery);
    const category = gallery.categories.find(({ id }) => id === gallery.category);
    const place = [branch.name, category?.name].filter(Boolean).join(' · ');
    const progress = gallery.progress && PROGRESS_LABELS[gallery.progress];
    const hiddenByProgress =
      matches === 0 &&
      countMatches(buildGallery(catalog, { ...filters, progress: null }, stateOf)) > 0;
    const anyStarted = specialties.some((item) => stateOf(item) !== 'not-started');
    return {
      name: branch.name,
      theme: BRANCH_THEME[branch.code],
      emblem: emblemUrl(branch),
      count,
      specialties,
      gallery,
      matches,
      status:
        gallery.search || progress
          ? `${matches} ${matches === 1 ? 'insignia encontrada' : 'insignias encontradas'}`
          : '',
      emptyHint: `Buscaste en ${[place, progress].filter(Boolean).join(' · ')}. Prueba con otra palabra.`,
      emptyByProgress: hiddenByProgress
        ? {
            title: anyStarted
              ? `Ninguna especialidad en «${progress}»`
              : 'Aún no empezaste ninguna especialidad',
            hint: anyStarted
              ? `Buscamos en ${place}${gallery.search ? ` con el texto «${gallery.search}»` : ''}.`
              : `Abre una ficha de ${branch.name} y marca los requisitos que ya cumpliste.`,
          }
        : null,
    };
  });

  private readonly search = viewChild(SpecialtySearch);
  private readonly progressFilter = viewChild(ProgressFilter);

  constructor() {
    restoreScrollWhen(() => this.view() !== undefined);
  }

  protected clearSearch(): void {
    this.filterState.update({ search: null });
    this.search()?.focus();
  }

  protected clearProgress(): void {
    this.filterState.update({ progress: null });
    this.progressFilter()?.focusAll();
  }
}

function countMatches({ groups }: Gallery): number {
  return groups.reduce((total, { specialties }) => total + specialties.length, 0);
}
