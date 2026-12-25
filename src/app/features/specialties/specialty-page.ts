import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  resource,
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';

import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { StateCard } from '@shared/components/state-card';

import { BackLink } from './components/back-link/back-link';
import { PrerequisiteNotice } from './components/prerequisite-notice/prerequisite-notice';
import { RelatedSpecialties } from './components/related-specialties/related-specialties';
import { SpecialtyActions } from './components/specialty-actions/specialty-actions';
import { SpecialtyChecklist } from './components/specialty-checklist/specialty-checklist';
import { SpecialtyHeader } from './components/specialty-header/specialty-header';
import { SpecialtyPrint } from './components/specialty-print/specialty-print';
import {
  SpecialtyCatalog,
  findAliasTarget,
  findBranch,
  findPrerequisites,
  findRetired,
  findSpecialty,
} from './services/specialty-catalog';
import { branchTitle, retiredTitle, specialtyTitle } from './specialty-previews';

/**
 * Ficha pública de una especialidad (`/especialidades/:rama/:slug`).
 *
 * @remarks
 * Solo busca en el catálogo de la rama de la URL: una homónima de otra rama no cuenta como resultado.
 * Una dirección anterior se sustituye en el historial por la vigente.
 */
@Component({
  selector: 'app-specialty-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    EmptyStateComponent,
    PrerequisiteNotice,
    RelatedSpecialties,
    SkeletonComponent,
    SpecialtyActions,
    SpecialtyChecklist,
    SpecialtyHeader,
    SpecialtyPrint,
    StateCard,
  ],
  host: {
    class: 'mx-auto block w-full max-w-3xl px-4 py-6 md:px-8 md:py-10 print:max-w-none print:p-0',
  },
  template: `
    @if (catalog.isLoading() || aliasTarget()) {
      <app-skeleton [lines]="8" label="Cargando la especialidad" />
    } @else if (catalog.error()) {
      <app-empty-state
        data-testid="specialty-error"
        title="No pudimos abrir la especialidad"
        description="Revisa tu conexión a internet y vuelve a intentarlo."
        actionLabel="Volver a intentar"
        (action)="catalog.reload()"
      />
    } @else if (match(); as found) {
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2 print:contents">
        <app-back-link class="print:hidden" [to]="'/especialidades/' + found.branch.slug">
          Especialidades de {{ found.branch.name }}
        </app-back-link>
        <app-specialty-actions [specialty]="found.specialty">
          <app-specialty-print
            class="print:float-right print:ml-6 print:pb-2"
            [specialty]="found.specialty"
          />
        </app-specialty-actions>
      </div>
      <article data-print-sheet class="flex flex-col gap-6 md:gap-8 print:block print:space-y-4">
        <app-specialty-header
          [specialty]="found.specialty"
          [branchName]="found.branch.name"
          [categoryName]="found.category.name"
        />
        @if (found.prerequisites.length) {
          <app-prerequisite-notice [prerequisites]="found.prerequisites" />
        }
        <app-specialty-checklist class="print:clear-both" [specialty]="found.specialty" />
        <app-related-specialties [catalog]="catalog.value()!" [specialty]="found.specialty" />
      </article>
    } @else if (retired(); as specialty) {
      <app-state-card
        data-testid="specialty-retired"
        variant="info"
        [title]="specialty.name + ' ya no es una especialidad vigente'"
        [ctaLabel]="'Ver las especialidades de ' + branch()!.name"
        [ctaLink]="'/especialidades/' + branch()!.slug"
      >
        Fue retirada del catálogo oficial. Puedes elegir otra especialidad de tu rama.
      </app-state-card>
    } @else {
      <app-state-card
        data-testid="specialty-not-found"
        variant="info"
        title="No encontramos esta especialidad"
        [ctaLabel]="branch() ? 'Ver las especialidades de ' + branch()!.name : 'Elegir una rama'"
        [ctaLink]="branch() ? '/especialidades/' + branch()!.slug : '/especialidades'"
      >
        Revisa que el enlace esté completo.
      </app-state-card>
    }
  `,
})
export class SpecialtyPage {
  private readonly specialtyCatalog = inject(SpecialtyCatalog);

  /** Segmento de rama de la URL. */
  readonly rama = input.required<string>();

  /** Segmento de especialidad de la URL. */
  readonly slug = input.required<string>();

  protected readonly branch = computed(() => findBranch(this.rama()));

  protected readonly catalog = resource({
    params: () => this.branch()?.code,
    loader: ({ params }) => this.specialtyCatalog.loadBranch(params),
  });

  protected readonly match = computed(() => {
    const branch = this.branch();
    if (!branch || !this.catalog.hasValue()) return undefined;
    const catalog = this.catalog.value();
    const found = findSpecialty(catalog, this.slug());
    return (
      found && { ...found, branch, prerequisites: findPrerequisites(catalog, found.specialty) }
    );
  });

  protected readonly retired = computed(() =>
    this.catalog.hasValue() ? findRetired(this.catalog.value(), this.slug()) : undefined,
  );

  protected readonly aliasTarget = computed(() =>
    this.catalog.hasValue() && !this.match() && !this.retired()
      ? findAliasTarget(this.catalog.value(), this.slug())
      : undefined,
  );

  constructor() {
    const title = inject(Title);
    const router = inject(Router);
    effect(() => {
      if (this.catalog.isLoading() || this.aliasTarget()) return;
      const found = this.match();
      const retired = this.retired();
      const branch = this.branch();
      if (found) title.setTitle(specialtyTitle(found.specialty, found.branch));
      else title.setTitle(retired && branch ? retiredTitle(retired, branch) : branchTitle(branch));
    });
    effect(() => {
      const target = this.aliasTarget();
      if (!target) return;
      void router.navigate(['/especialidades', this.rama(), target], {
        replaceUrl: true,
        queryParamsHandling: 'preserve',
        preserveFragment: true,
      });
    });
  }
}
