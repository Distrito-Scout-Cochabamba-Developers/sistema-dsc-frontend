/**
 * Modal de creación/edición del catálogo de módulos. Emite el draft; la página persiste vía API.
 */
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormField, form, required, validate, submit } from '@angular/forms/signals';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';
import { TextareaComponent } from '@shared/components/form-controls/textarea/textarea.component';
import { DialogComponent } from '@shared/components/overlays/dialog/dialog';

import type { CatalogTrainingLineDto, WriteTrainingModuleDto } from '../training-catalog.models';

@Component({
  selector: 'app-training-catalog-form-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ErrorNotice,
    FormField,
    ButtonComponent,
    CheckboxComponent,
    DialogComponent,
    TextFieldComponent,
    TextareaComponent,
  ],
  templateUrl: './training-catalog-form-modal.html',
  host: { class: 'contents' },
})
export class TrainingCatalogFormModal {
  /** Muestra la ventana. */
  readonly open = input(false);

  /** Módulo a editar; `null` es alta. */
  readonly module = input<TrainingModuleApiDto | null>(null);

  /** Líneas de `GET /api/v1/admin/training-lines`. */
  readonly trainingLines = input<readonly CatalogTrainingLineDto[]>([]);

  /** Error RFC 7807 de un intento de guardar. */
  readonly saveError = input('');

  /** True mientras POST/PUT está en curso. */
  readonly submitting = input(false);

  /** Cierre (cancelar, X, fondo o Escape). */
  readonly closed = output<void>();

  /** Draft válido para persistir. */
  readonly saved = output<WriteTrainingModuleDto>();

  protected readonly formModel = signal<WriteTrainingModuleDto>({
    name: '',
    description: '',
    trainingLineCodes: [],
  });

  protected readonly catalogForm = form(this.formModel, (p) => {
    const message = 'El nombre es obligatorio';
    required(p.name, { message });
    validate(p.name, ({ value }) =>
      value() && !value().trim() ? { kind: 'required', message } : undefined,
    );
  });

  protected readonly lineError = signal('');
  private readonly attempted = signal(false);

  /** Error del nombre, solo tras intentar guardar. */
  protected readonly nameError = computed(() =>
    this.attempted() ? (this.catalogForm.name().errors()[0]?.message ?? '') : '',
  );

  protected readonly isEdit = computed(() => this.module() !== null);

  protected readonly title = computed(() =>
    this.isEdit() ? 'Editar módulo' : 'Nuevo módulo',
  );

  constructor() {
    effect(() => {
      if (!this.open()) {
        return;
      }
      const current = this.module();
      this.lineError.set('');
      this.attempted.set(false);
      this.formModel.set({
        name: current?.name ?? '',
        description: current?.description ?? '',
        trainingLineCodes: current?.trainingLines.map((line) => line.code) ?? [],
      });
    });
  }

  /**
   * Marca o desmarca una línea de formación.
   *
   * @param code - Código PJ / GI / AE.
   * @param checked - Estado del checkbox.
   */
  /**
   * Marca o desmarca una línea de formación.
   *
   * @param code - Código PJ / GI / AE.
   * @param checked - Nuevo estado del checkbox.
   */
  protected onLineToggle(code: string, checked: boolean): void {
    this.formModel.update((draft) => {
      const next = new Set(draft.trainingLineCodes);
      if (checked) {
        next.add(code);
      } else {
        next.delete(code);
      }
      return { ...draft, trainingLineCodes: [...next] };
    });
    this.lineError.set('');
  }

  /**
   * Indica si una línea está seleccionada.
   *
   * @param code - Código de línea.
   */
  protected isLineSelected(code: string): boolean {
    return this.formModel().trainingLineCodes.includes(code);
  }

  /**
   * Valida el formulario y emite el draft.
   *
   * @param event - Submit del formulario.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    this.attempted.set(true);
    if (this.catalogForm.name().invalid()) {
      this.catalogForm.name().focusBoundControl();
      return;
    }
    void submit(this.catalogForm, async () => {
      const draft = this.formModel();
      if (draft.trainingLineCodes.length === 0) {
        this.lineError.set('Elige al menos una línea de formación.');
        return;
      }
      this.saved.emit({
        name: draft.name.trim(),
        description: draft.description.trim(),
        trainingLineCodes: draft.trainingLineCodes,
      });
    });
  }
}
