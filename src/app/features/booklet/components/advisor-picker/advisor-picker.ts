import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  PersonSearch,
  type PersonSearchOption,
} from '@shared/components/form-controls/person-search/person-search';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import { BookletStartBlockedError, bookletErrorMessage } from '../../booklet.errors';
import { BookletService } from '../../services/booklet.service';

/**
 * Elección del Asesor Personal de Formación con la que se inicia un cuadernillo: lista de
 * elegibles con búsqueda, confirmación y envío de la solicitud.
 */
@Component({
  selector: 'app-advisor-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, DialogComponent, PersonSearch],
  host: { class: 'block' },
  templateUrl: './advisor-picker.html',
})
export class AdvisorPicker {
  private readonly service = inject(BookletService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  /** Nombre del nivel que corresponde al dirigente. */
  readonly levelName = input.required<string>();

  /** El estado del dirigente cambió (se inició el cuadernillo o ya no puede): hay que recargar. */
  readonly startChanged = output<void>();

  /** El dirigente desistió de elegir. */
  readonly cancelled = output<void>();

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  protected readonly query = signal('');
  protected readonly selected = signal<PersonSearchOption | null>(null);
  protected readonly confirming = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal('');

  protected readonly advisors = rxResource({
    params: () => ({ search: this.query() }),
    stream: ({ params }) => this.service.searchAdvisors(params.search),
  });

  protected readonly candidates = computed<readonly PersonSearchOption[]>(() =>
    this.advisors.hasValue()
      ? this.advisors.value().map(({ personId, fullName, scoutGroup }) =>
          scoutGroup ? { personId, fullName, secondaryText: scoutGroup } : { personId, fullName },
        )
      : [],
  );

  /** No hay ningún elegible en el distrito (no es una búsqueda sin resultados). */
  protected readonly noAdvisors = computed(
    () => !this.query() && this.advisors.hasValue() && this.candidates().length === 0,
  );

  protected readonly searchError = computed(() => {
    const error = this.advisors.error();
    return error
      ? bookletErrorMessage(error, 'No se pudo cargar la lista de asesores. Inténtalo de nuevo.')
      : '';
  });

  constructor() {
    // El botón que abre esta sección desaparece: sin esto el foco del teclado se perdería.
    afterNextRender(() => this.heading().nativeElement.focus());
  }

  protected choose(advisor: PersonSearchOption): void {
    this.selected.set(advisor);
    this.submitError.set('');
    this.confirming.set(true);
  }

  protected closeConfirmation(): void {
    if (!this.submitting()) {
      this.confirming.set(false);
    }
  }

  protected submit(): void {
    const advisor = this.selected();
    if (!advisor || this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.submitError.set('');
    this.service
      .startBooklet(advisor.personId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.toasts.success(`Solicitud enviada a ${advisor.fullName}.`);
          this.finish();
        },
        error: (error: unknown) => this.onError(error),
      });
  }

  private onError(error: unknown): void {
    const message = bookletErrorMessage(error, 'No se pudo enviar la solicitud. Inténtalo de nuevo.');
    if (error instanceof BookletStartBlockedError) {
      this.toasts.error(message);
      this.finish();
      return;
    }
    this.submitting.set(false);
    this.submitError.set(message);
  }

  private finish(): void {
    this.submitting.set(false);
    this.confirming.set(false);
    this.startChanged.emit();
  }
}
