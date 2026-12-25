import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { specialtyPath } from '../../services/specialty-catalog';
import type { Specialty } from '../../specialty.models';
import { SpecialtyBadge } from '../specialty-badge/specialty-badge';

/**
 * Aviso con las especialidades que se deben obtener antes que la consultada (presentational).
 *
 * @remarks
 * Solo informa: no bloquea la lectura ni depende de las marcas. Mostrarlo si hay alguna.
 */
@Component({
  selector: 'app-prerequisite-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, SpecialtyBadge],
  host: { class: 'block' },
  templateUrl: './prerequisite-notice.html',
})
export class PrerequisiteNotice {
  readonly prerequisites = input.required<readonly Specialty[]>();

  protected readonly path = specialtyPath;
}
