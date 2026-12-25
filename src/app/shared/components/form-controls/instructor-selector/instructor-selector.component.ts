import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
  signal,
} from '@angular/core';

import { ButtonComponent } from '../../buttons/button/button.component';
import { TextFieldComponent } from '../text-field/text-field.component';

/**
 * Modalidad de disertante seleccionable en el control compartido.
 */
export type InstructorSelectionType = 'INTERNAL' | 'EXTERNAL';

/**
 * Opción de candidato interno devuelta por el padre para el autocompletado.
 */
export interface InstructorCandidateOption {
  /** Identificador de la cuenta de usuario activa. */
  readonly userId: number;
  /** Identificador de la persona asociada a la cuenta. */
  readonly personId: number;
  /** Nombre completo del dirigente. */
  readonly fullName: string;
  /** Correo institucional o de acceso de la cuenta. */
  readonly email: string;
  /** Códigos de rol activos del dirigente. */
  readonly roles?: readonly string[];
}

/**
 * Estado completo emitido y controlado por {@link InstructorSelectorComponent}.
 */
export interface InstructorSelectionValue {
  /** Tipo de disertante seleccionado (`INTERNAL` o `EXTERNAL`). */
  readonly type: InstructorSelectionType;
  /** Id del usuario seleccionado en modo interno. */
  readonly userId: number | null;
  /** Id de la persona seleccionada en modo interno. */
  readonly personId: number | null;
  /** Nombre visible del candidato interno seleccionado. */
  readonly selectedLabel: string;
  /** Nombre completo cuando el disertante es externo sin cuenta. */
  readonly externalName: string;
  /** Teléfono obligatorio cuando el disertante es externo. */
  readonly externalPhone: string;
  /** Institución opcional cuando el disertante es externo. */
  readonly externalInstitution: string;
}

/** Errores del disertante, cada uno bajo su campo. */
export interface InstructorSelectionErrors {
  readonly search?: string;
  readonly name?: string;
  readonly phone?: string;
}

/**
 * Crea un valor inicial vacío para {@link InstructorSelectorComponent}.
 *
 * @returns Estado inicial en modo interno sin candidato seleccionado.
 */
export function createEmptyInstructorSelection(): InstructorSelectionValue {
  return {
    type: 'INTERNAL',
    userId: null,
    personId: null,
    selectedLabel: '',
    externalName: '',
    externalPhone: '',
    externalInstitution: '',
  };
}

/**
 * Selector reutilizable para asignar un disertante interno (búsqueda con autocompletado)
 * o externo sin cuenta (nombre y teléfono obligatorios, institución opcional).
 *
 * Componente presentacional puro en `shared/`: recibe las sugerencias y el estado de búsqueda
 * desde el padre mediante `input()` y notifica cambios de búsqueda y selección mediante `output()`.
 */
@Component({
  selector: 'app-instructor-selector',
  standalone: true,
  imports: [ButtonComponent, TextFieldComponent],
  templateUrl: './instructor-selector.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class InstructorSelectorComponent {
  /** Prefijo único para los `id` de controles internos y accesibilidad. */
  readonly idPrefix = input.required<string>();

  /** Estado actual de la selección del disertante. */
  readonly value = model<InstructorSelectionValue>(createEmptyInstructorSelection());

  /** Sugerencias de dirigentes internos provistas por el componente contenedor. */
  readonly candidates = input<readonly InstructorCandidateOption[]>([]);

  /** Indica si una búsqueda de candidatos internos está en curso. */
  readonly searching = input<boolean>(false);

  /** Error de consulta al buscar candidatos internos. */
  readonly searchError = input<string>('');

  /** Deshabilita todos los controles del selector. */
  readonly disabled = input<boolean>(false);

  /** Indica si la asignación del disertante es obligatoria. */
  readonly required = input<boolean>(false);

  /** Errores de validación por campo. */
  readonly errors = input<InstructorSelectionErrors>({});

  /** Se emite cuando el usuario escribe o enfoca el buscador de disertante interno. */
  readonly searchChange = output<string>();

  /** Se emite cada vez que cambia el tipo, el candidato interno o algún campo externo. */
  readonly selectionChange = output<InstructorSelectionValue>();

  /** Texto actual del cuadro de búsqueda interna. */
  protected readonly searchQuery = signal('');

  /** Controla la visibilidad de la lista desplegable de sugerencias. */
  protected readonly dropdownOpen = signal(false);

  /** Indica si ya existe un candidato interno seleccionado. */
  protected readonly hasInternalSelection = computed(
    () =>
      this.value().type === 'INTERNAL' &&
      this.value().userId !== null &&
      this.value().personId !== null,
  );

  /**
   * Cambia la modalidad entre disertante interno (`INTERNAL`) y externo (`EXTERNAL`).
   *
   * @param nextType - Modalidad elegida.
   */
  protected selectType(nextType: InstructorSelectionType): void {
    if (this.disabled() || this.value().type === nextType) {
      return;
    }

    this.dropdownOpen.set(false);
    this.updateValue({
      ...this.value(),
      type: nextType,
    });
  }

  /**
   * Procesa la escritura en el campo de búsqueda interna y solicita sugerencias al padre.
   *
   * @param query - Texto ingresado por el usuario.
   */
  protected onSearchInput(query: string): void {
    this.searchQuery.set(query);
    this.dropdownOpen.set(true);

    if (this.hasInternalSelection()) {
      this.updateValue({
        ...this.value(),
        userId: null,
        personId: null,
        selectedLabel: '',
      });
    }

    this.searchChange.emit(query);
  }

  /**
   * Abre las sugerencias al enfocar el buscador interno cuando aún no hay candidato elegido.
   */
  protected onSearchFocus(): void {
    if (this.disabled() || this.hasInternalSelection()) {
      return;
    }
    this.dropdownOpen.set(true);
    if (this.candidates().length === 0) {
      this.searchChange.emit(this.searchQuery());
    }
  }

  /**
   * Selecciona un dirigente candidato de la lista de autocompletado.
   *
   * @param candidate - Opción elegida.
   */
  protected selectCandidate(candidate: InstructorCandidateOption): void {
    if (this.disabled()) {
      return;
    }

    this.searchQuery.set(candidate.fullName);
    this.dropdownOpen.set(false);
    this.updateValue({
      ...this.value(),
      type: 'INTERNAL',
      userId: candidate.userId,
      personId: candidate.personId,
      selectedLabel: candidate.fullName,
    });
  }

  /**
   * Limpia el dirigente seleccionado para permitir una nueva búsqueda.
   */
  protected clearInternalSelection(): void {
    if (this.disabled()) {
      return;
    }

    this.searchQuery.set('');
    this.dropdownOpen.set(true);
    this.updateValue({
      ...this.value(),
      userId: null,
      personId: null,
      selectedLabel: '',
    });
    this.searchChange.emit('');
  }

  /**
   * Actualiza un campo del formulario de disertante externo.
   *
   * @param field - Propiedad externa a modificar.
   * @param fieldValue - Nuevo texto ingresado.
   */
  protected updateExternalField(
    field: 'externalName' | 'externalPhone' | 'externalInstitution',
    fieldValue: string,
  ): void {
    if (this.value()[field] === fieldValue) {
      return;
    }

    this.updateValue({
      ...this.value(),
      type: 'EXTERNAL',
      [field]: fieldValue,
    });
  }

  private updateValue(next: InstructorSelectionValue): void {
    this.value.set(next);
    this.selectionChange.emit(next);
  }
}
