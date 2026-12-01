/**
 * Modal para programar módulo: fecha, horas, lugar y cupo máximo opcional sobre un módulo del catálogo.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import type { TrainingModuleApiDto } from '@core/models/attendance-api.models';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { CapacitySelectorComponent } from '@shared/components/form-controls/capacity-selector/capacity-selector.component';
import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
import {
  SelectComponent,
  type SelectOption,
} from '@shared/components/form-controls/select/select.component';
import {
  SessionSchedulePickerComponent,
  type SessionScheduleValue,
} from '@shared/components/form-controls/session-schedule-picker/session-schedule-picker.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

import type { ConvocatoriaDraft, FacilityApiDto } from '../training-catalog.models';

/** Desfase horario fijo de Cochabamba (`America/La_Paz`, UTC-04:00). */
const BOLIVIA_OFFSET_MS = -4 * 60 * 60 * 1000;

/**
 * Formatea la fecha actual (más opcionalmente `offsetDays`) en zona horaria de Cochabamba (`-04:00`).
 *
 * @param offsetDays - Días a sumar a la fecha local de Bolivia.
 * @param now - Reloj de referencia.
 * @returns Fecha en formato `YYYY-MM-DD`.
 */
export function boliviaIsoDate(offsetDays = 0, now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + BOLIVIA_OFFSET_MS);
  shifted.setUTCDate(shifted.getUTCDate() + offsetDays);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const day = String(shifted.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Determina si la fecha y hora de inicio de un bloque son anteriores al momento actual en Cochabamba (`-04:00`).
 *
 * @param sessionDate - Fecha en formato `YYYY-MM-DD`.
 * @param startTime - Hora en formato `HH:mm` o `HH:mm:ss`.
 * @param now - Reloj de referencia.
 * @returns `true` cuando el inicio es anterior al instante actual.
 */
export function isPastBoliviaSchedule(
  sessionDate: string,
  startTime: string,
  now: Date = new Date(),
): boolean {
  const normalizedTime = startTime.length === 5 ? `${startTime}:00` : startTime;
  const startsAtMs = Date.parse(`${sessionDate}T${normalizedTime}-04:00`);
  if (Number.isNaN(startsAtMs)) {
    return true;
  }
  return startsAtMs < now.getTime();
}

@Component({
  selector: 'app-training-catalog-session-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CapacitySelectorComponent,
    CheckboxComponent,
    SelectComponent,
    SessionSchedulePickerComponent,
    TextFieldComponent,
  ],
  templateUrl: './training-catalog-session-modal.html',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class TrainingCatalogSessionModal {
  private readonly destroyRef = inject(DestroyRef);

  /** Controla visibilidad del `<dialog>`. */
  readonly open = input(false);

  /** Módulo del catálogo de módulos sobre el que se abre la programación. */
  readonly module = input<TrainingModuleApiDto | null>(null);

  /** Sedes activas disponibles desde el catálogo de la API. */
  readonly facilities = input<readonly FacilityApiDto[]>([]);

  /** Indica si el rol actual puede ampliar el cupo por encima de la sede o quitar el límite. */
  readonly canExpandCapacity = input(true);

  /** Error RFC 7807 de un intento de crear. */
  readonly saveError = input('');

  /** True mientras el POST está en curso. */
  readonly submitting = input(false);

  /** Cierre (cancelar, backdrop o Escape). */
  readonly closed = output<void>();

  /** Draft válido para `POST .../sessions`. */
  readonly saved = output<ConvocatoriaDraft>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly capacitySelector = viewChild(CapacitySelectorComponent);

  protected readonly minDate = signal<string>(boliviaIsoDate());
  protected readonly formModel = signal<SessionScheduleValue>({
    sessionDate: boliviaIsoDate(2),
    startTime: '08:30',
    endTime: '12:30',
  });

  protected readonly extraBlocks = signal<SessionScheduleValue[]>([]);
  protected readonly isRegistrationOpen = signal(true);
  protected readonly selectedFacilityId = signal('');
  protected readonly customLocation = signal('');
  protected readonly capacity = signal<number | null>(null);
  protected readonly capacityInvalid = signal(false);
  protected readonly capacityManuallyEdited = signal(false);
  protected readonly timeError = signal('');

  protected readonly facilityOptions = computed<SelectOption[]>(() =>
    this.facilities().map((facility) => ({
      value: String(facility.id),
      label:
        facility.capacity !== null
          ? `${facility.name} (cupo ref. ${facility.capacity})`
          : facility.name,
    })),
  );

  protected readonly selectedFacility = computed<FacilityApiDto | null>(() => {
    const id = Number.parseInt(this.selectedFacilityId(), 10);
    if (!Number.isFinite(id)) {
      return null;
    }
    return this.facilities().find((item) => item.id === id) ?? null;
  });

  protected readonly capacityHint = computed(() => {
    const facility = this.selectedFacility();
    if (!facility || facility.capacity === null) {
      return '';
    }
    return this.canExpandCapacity()
      ? `Capacidad referencial de la sede: ${facility.capacity} plazas (puedes ajustarla o dejarla sin límite).`
      : `Tope de la sede seleccionada: ${facility.capacity} plazas. Secretaría Distrital no puede superarlo ni dejarlo sin límite.`;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      document.body.style.removeProperty('overflow');
    });

    effect(() => {
      if (!this.open()) {
        return;
      }
      this.minDate.set(boliviaIsoDate());
      this.timeError.set('');
      this.isRegistrationOpen.set(true);
      this.selectedFacilityId.set('');
      this.customLocation.set('');
      this.capacity.set(null);
      this.capacityInvalid.set(false);
      this.capacityManuallyEdited.set(false);
      this.capacitySelector()?.reset(null);
      this.extraBlocks.set([]);
      this.formModel.set({
        sessionDate: boliviaIsoDate(2),
        startTime: '08:30',
        endTime: '12:30',
      });
    });

    effect(() => {
      const el = this.dialog()?.nativeElement;
      if (!el) {
        return;
      }
      if (this.open()) {
        document.body.style.overflow = 'hidden';
        if (!el.open && typeof el.showModal === 'function') {
          el.showModal();
        }
      } else {
        document.body.style.removeProperty('overflow');
        if (el.open && typeof el.close === 'function') {
          el.close();
        }
      }
    });
  }

  /**
   * Actualiza el bloque horario principal desde el control compartido.
   *
   * @param value - Nuevo valor del bloque principal.
   */
  protected onPrimaryChange(value: SessionScheduleValue): void {
    this.formModel.set(value);
  }

  /** Añade un segundo (o siguiente) bloque de horario. */
  protected addBlock(): void {
    const first = this.formModel();
    this.extraBlocks.update((blocks) => [
      ...blocks,
      {
        sessionDate: first.sessionDate || boliviaIsoDate(2),
        startTime: '14:00',
        endTime: '18:00',
      },
    ]);
  }

  /**
   * Quita un bloque extra.
   *
   * @param index - Posición en `extraBlocks`.
   */
  protected removeBlock(index: number): void {
    this.extraBlocks.update((blocks) => blocks.filter((_, i) => i !== index));
  }

  /**
   * Actualiza un bloque adicional desde el control compartido.
   *
   * @param index - Posición en `extraBlocks`.
   * @param value - Nuevo valor de fecha y rango horario.
   */
  protected updateExtra(index: number, value: SessionScheduleValue): void {
    this.extraBlocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? value : block)),
    );
  }

  /**
   * Cambia si la programación admite inscripción.
   *
   * @param event - Change del checkbox.
   */
  protected onRegistrationToggle(event: Event): void {
    this.isRegistrationOpen.set((event.target as HTMLInputElement).checked);
  }

  /** El usuario cerró el diálogo nativo. */
  protected onNativeClose(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  /**
   * Actualiza la sede elegida y sugiere su cupo si aplica.
   *
   * @param facilityId - Identificador de sede en texto o vacío.
   */
  protected onFacilityChange(facilityId: string): void {
    this.selectedFacilityId.set(facilityId);
    const id = Number.parseInt(facilityId, 10);
    const facility = Number.isFinite(id)
      ? (this.facilities().find((item) => item.id === id) ?? null)
      : null;

    if (facility && facility.capacity !== null) {
      const current = this.capacity();
      const shouldPrefill =
        !this.capacityManuallyEdited() ||
        (!this.canExpandCapacity() && (current === null || current > facility.capacity));
      if (shouldPrefill) {
        this.capacity.set(facility.capacity);
        this.capacitySelector()?.reset(facility.capacity);
        this.capacityInvalid.set(false);
      }
      return;
    }

    if (!this.capacityManuallyEdited()) {
      this.capacity.set(null);
      this.capacitySelector()?.reset(null);
      this.capacityInvalid.set(false);
    }
  }

  /**
   * Actualiza la ubicación adicional o enlace virtual.
   *
   * @param value - Texto ingresado.
   */
  protected onCustomLocationChange(value: string): void {
    this.customLocation.set(value);
  }

  /**
   * Registra cambios manuales del cupo máximo.
   *
   * @param value - Cupo emitido (`null` si es ilimitado).
   */
  protected onCapacityChange(value: number | null): void {
    this.capacityManuallyEdited.set(true);
    this.capacity.set(value);
  }

  /**
   * Registra si el selector de cupo tiene una entrada inválida.
   *
   * @param invalid - `true` cuando el cupo finito está vacío, negativo o decimal.
   */
  protected onCapacityInvalidChange(invalid: boolean): void {
    this.capacityInvalid.set(invalid);
  }

  /**
   * Valida bloques completos, fechas no pasadas en `-04:00`, rangos horarios, lugar y cupo, y emite el draft.
   *
   * @param event - Submit.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    const schedules = [this.formModel(), ...this.extraBlocks()];
    const scheduleError = validateSchedules(schedules);
    if (scheduleError) {
      this.timeError.set(scheduleError);
      return;
    }

    const trimmedLocation = this.customLocation().trim();
    if (trimmedLocation.length > 200) {
      this.timeError.set('La ubicación o enlace no puede superar los 200 caracteres.');
      return;
    }

    const capacity = this.capacity();
    if (this.capacityInvalid() || (capacity !== null && (!Number.isInteger(capacity) || capacity < 0))) {
      this.timeError.set(
        'Ingresa un cupo máximo entero mayor o igual a 0 o activa «Sin cupo límite».',
      );
      return;
    }

    const parsedFacilityId = Number.parseInt(this.selectedFacilityId(), 10);
    const facilityId = Number.isFinite(parsedFacilityId) ? parsedFacilityId : null;

    this.timeError.set('');
    this.saved.emit({
      isRegistrationOpen: this.isRegistrationOpen(),
      facilityId,
      customLocation: trimmedLocation,
      capacity,
      schedules,
    });
  }
}

function validateSchedules(schedules: readonly SessionScheduleValue[]): string {
  const now = new Date();
  for (const block of schedules) {
    if (!block.sessionDate.trim() || !block.startTime.trim() || !block.endTime.trim()) {
      return 'Completa la fecha, hora de inicio y hora de fin en todos los bloques.';
    }
    if (block.endTime <= block.startTime) {
      return 'La hora de fin debe ser posterior a la de inicio.';
    }
    if (isPastBoliviaSchedule(block.sessionDate, block.startTime, now)) {
      return 'No puedes programar una sesión en una fecha u hora pasada.';
    }
  }
  return '';
}
