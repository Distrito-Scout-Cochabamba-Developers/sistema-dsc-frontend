import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';

import { RANDOM_SOURCE, pickRandom } from '../../services/random-specialty';
import { specialtyPath } from '../../services/specialty-urls';
import type { Specialty } from '../../specialty.models';

/** Botón que abre una ficha al azar entre las recibidas, sin usar historial ni progreso. */
@Component({
  selector: 'app-surprise-me',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent],
  host: { class: 'block' },
  template: `
    <app-button
      data-testid="surprise-me"
      variant="outline"
      size="lg"
      label="¡Sorpréndeme!"
      (clicked)="open()"
    />
  `,
})
export class SurpriseMe {
  private readonly router = inject(Router);
  private readonly random = inject(RANDOM_SOURCE);

  /** Fichas publicadas de la rama. */
  readonly specialties = input.required<readonly Specialty[]>();

  protected open(): void {
    const specialty = pickRandom(this.specialties(), this.random);
    if (specialty) void this.router.navigateByUrl(specialtyPath(specialty));
  }
}
