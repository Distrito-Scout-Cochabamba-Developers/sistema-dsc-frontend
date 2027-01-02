import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import {
  PersonSearch,
  type PersonSearchOption,
} from '@shared/components/form-controls/person-search/person-search';

import { TrainingHistoryService } from '../../services/training-history.service';
import { trainingHistoryErrorMessage, unwrapResourceError } from '../../training-history.errors';

/** Caracteres mínimos que acepta `GET /api/v1/training-history/leaders`. */
const MIN_SEARCH_LENGTH = 3;

/**
 * Búsqueda de un dirigente por Carnet de Identidad o nombre; consulta la API y emite el elegido.
 * Solo para los roles que consultan historiales ajenos.
 */
@Component({
  selector: 'app-leader-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PersonSearch],
  template: `
    <app-person-search
      [inputId]="inputId()"
      label="Dirigente"
      [minLength]="minSearchLength"
      [candidates]="candidates()"
      [searching]="results.isLoading()"
      [searchError]="searchError()"
      (searchChange)="query.set($event)"
      (selectionChange)="leaderSelected.emit($event)"
    />
  `,
  host: { class: 'block' },
})
export class LeaderPicker {
  private readonly service = inject(TrainingHistoryService);

  /** Identificador del campo de búsqueda. */
  readonly inputId = input.required<string>();

  /** Dirigente elegido. */
  readonly leaderSelected = output<PersonSearchOption>();

  protected readonly minSearchLength = MIN_SEARCH_LENGTH;
  protected readonly query = signal('');

  protected readonly results = rxResource({
    params: () => (this.query().length >= MIN_SEARCH_LENGTH ? { search: this.query() } : undefined),
    stream: ({ params }) => this.service.searchLeaders(params.search),
  });

  protected readonly candidates = computed<readonly PersonSearchOption[]>(() =>
    this.results.hasValue()
      ? this.results
          .value()
          .map(({ personId, fullName, ci, groupName }) =>
            groupName
              ? { personId, fullName, ci, secondaryText: groupName }
              : { personId, fullName, ci },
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
}
