import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

import {
  PersonSearch,
  type PersonSearchOption,
} from '@shared/components/form-controls/person-search/person-search';
import { TrainingHistoryService } from './services/training-history.service';
import { trainingHistoryErrorMessage, unwrapResourceError } from './training-history.errors';

/** Caracteres mínimos que acepta `GET /api/v1/training-history/leaders`. */
const MIN_SEARCH_LENGTH = 3;

/**
 * Búsqueda de dirigentes por Carnet de Identidad o nombre para abrir su historial formativo;
 * solo para Secretaría Distrital, Responsable de Formación Distrital y Coordinador de Adultos
 * en el Escultismo (la ruta la protege `roleGuard`).
 */
@Component({
  selector: 'app-leader-search-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PersonSearch],
  template: `
    <section class="mx-auto max-w-3xl flex flex-col gap-6 md:gap-8 px-4 py-6 md:px-8 md:py-10">
      <header class="border-b border-dsc-border pb-5">
        <h1 class="m-0 text-headline-lg font-bold tracking-tight text-dsc-text md:text-headline-lg-desktop">
          Historial formativo de dirigentes
        </h1>
        <p class="mt-2 mb-0 max-w-2xl text-body text-dsc-muted">
          Busca a un dirigente para consultar sus niveles de formación y sus módulos aprobados.
        </p>
      </header>
      <app-person-search
        data-testid="leader-search"
        inputId="leader-search-input"
        label="Dirigente"
        [minLength]="minSearchLength"
        [candidates]="candidates()"
        [searching]="results.isLoading()"
        [searchError]="searchError()"
        (searchChange)="query.set($event)"
        (selectionChange)="openHistory($event)"
      />
    </section>
  `,
})
export class LeaderSearchPage {
  private readonly service = inject(TrainingHistoryService);
  private readonly router = inject(Router);

  protected readonly minSearchLength = MIN_SEARCH_LENGTH;
  protected readonly query = signal('');

  protected readonly results = rxResource({
    params: () => (this.query().length >= MIN_SEARCH_LENGTH ? { search: this.query() } : undefined),
    stream: ({ params }) => this.service.searchLeaders(params.search),
  });

  protected readonly candidates = computed<readonly PersonSearchOption[]>(() =>
    this.results.hasValue()
      ? this.results.value().map(({ personId, fullName, ci, groupName }) =>
          groupName ? { personId, fullName, ci, secondaryText: groupName } : { personId, fullName, ci },
        )
      : [],
  );

  protected readonly searchError = computed(() => {
    const error = this.results.error();
    return error
      ? trainingHistoryErrorMessage(
          unwrapResourceError(error),
          'No se pudo buscar dirigentes. Inténtalo de nuevo.',
        )
      : '';
  });

  protected openHistory(leader: PersonSearchOption): void {
    void this.router.navigate(['/formacion/dirigentes', leader.personId, 'historial']);
  }
}
