import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import { apiUrl } from '@core/utils/api-url.utils';

/** Participación anterior a la promoción, con la asistencia de la programación. */
interface RoverProgramming {
  readonly programmingId: number;
  readonly moduleName: string;
  readonly date: string | null;
  readonly present: boolean | null;
}

/** Historial personal para los dirigentes que se inscribieron como Rover sin cuenta. */
@Component({
  selector: 'app-training-history-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mx-auto max-w-3xl space-y-6 px-4 py-6 md:px-8 md:py-10">
      <h1 class="text-headline-lg font-bold text-dsc-navy">Mis participaciones como Rover</h1>
      @if (history(); as result) {
        @if (result.error) {
          <p role="alert">{{ result.error }}</p>
        } @else {
          <ul
            class="divide-y divide-dsc-border rounded-xl border border-dsc-border bg-dsc-background"
          >
            @for (item of result.items; track item.programmingId) {
              <li class="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <h2 class="font-semibold text-dsc-navy">{{ item.moduleName }}</h2>
                  @if (item.date) {
                    <p class="text-sm text-dsc-muted">{{ formatDate(item.date) }}</p>
                  }
                </div>
                <span class="font-medium text-dsc-dark">
                  {{
                    item.present === null
                      ? 'Asistencia sin registrar'
                      : item.present
                        ? 'Presente'
                        : 'Ausente'
                  }}
                </span>
              </li>
            } @empty {
              <li class="p-4">No tienes participaciones como Rover sin cuenta.</li>
            }
          </ul>
        }
      } @else {
        <p role="status">Cargando participaciones…</p>
      }
    </section>
  `,
})
export class TrainingHistoryPage {
  protected readonly history = toSignal(
    inject(HttpClient)
      .get<{ roverProgrammings: readonly RoverProgramming[] }>(
        apiUrl('/api/v1/me/training-history'),
      )
      .pipe(
        map(({ roverProgrammings }) => ({ items: roverProgrammings, error: '' })),
        catchError((error: unknown) =>
          of({
            items: [],
            error:
              error instanceof HttpErrorResponse && error.status === 404
                ? 'El historial está disponible para dirigentes.'
                : 'No se pudo cargar tu historial. Vuelve a intentarlo.',
          }),
        ),
      ),
  );

  /** Presenta la fecha local de la programación sin desplazarla por la zona horaria del navegador. */
  protected formatDate(date: string): string {
    return new Intl.DateTimeFormat('es-BO', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      timeZone: 'UTC',
    }).format(new Date(date));
  }
}
