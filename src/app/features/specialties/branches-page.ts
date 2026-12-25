import { ChangeDetectionStrategy, Component, inject, resource } from '@angular/core';

import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';

import { BranchCard } from './components/branch-card/branch-card';
import { SpecialtyCatalogService } from './services/specialty-catalog.service';

/** Elección de rama del catálogo público (`/especialidades`). */
@Component({
  selector: 'app-branches-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BranchCard, EmptyStateComponent, SkeletonComponent],
  host: {
    class: 'mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 md:gap-8 md:px-8 md:py-10',
  },
  template: `
    <header>
      <h1
        class="m-0 text-headline-lg font-bold tracking-tight text-dsc-text md:text-headline-lg-desktop"
      >
        Especialidades
      </h1>
      <p class="mt-1 mb-0 text-body text-dsc-muted">Elige tu rama para ver sus insignias.</p>
    </header>
    @if (branches.isLoading()) {
      <app-skeleton [lines]="6" label="Cargando las ramas" />
    } @else if (branches.error()) {
      <app-empty-state
        data-testid="branches-error"
        title="No pudimos abrir las especialidades"
        description="Revisa tu conexión a internet y vuelve a intentarlo."
        actionLabel="Volver a intentar"
        (action)="branches.reload()"
      />
    } @else {
      <ul class="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 sm:gap-6" role="list">
        @for (item of branches.value(); track item.branch.code) {
          <li><app-branch-card [branch]="item.branch" [count]="item.count" /></li>
        }
      </ul>
    }
  `,
})
export class BranchesPage {
  private readonly catalog = inject(SpecialtyCatalogService);

  protected readonly branches = resource({ loader: () => this.catalog.loadBranchCounts() });
}
