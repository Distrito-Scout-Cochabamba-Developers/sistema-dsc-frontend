/**
 * Modal para programar módulo: fecha, horas, lugar, cupo máximo opcional y disertante (interno o externo)
 * sobre un módulo del catálogo de módulos.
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
  createEmptyInstructorSelection,
  InstructorSelectorComponent,
  type InstructorCandidateOption,
  type InstructorSelectionValue,
} from '@shared/components/form-controls/instructor-selector/instructor-selector.component';
import {
  SessionSchedulePickerComponent,
  type SessionScheduleValue,
} from '@shared/components/form-controls/session-schedule-picker/session-schedule-picker.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

import {
  isAdminSessionEditable,
  sessionImmutabilityMessage,
  type AdminModuleScheduleApiDto,
  type AdminModuleSessionApiDto,
  type AdminSessionInstructorApiDto,
  type FacilityApiDto,
  type SessionModality,
  type TrainingSessionDraft,
  type WriteTrainingModuleInstructorDto,
} from '../training-catalog.models';

/** Desfase horario fijo de Cochabamba (`America/La_Paz`, UTC-04:00). */
const BOLIVIA_OFFSET_MS = -4 * 60 * 60 * 1000;

/** Estado de un bloque adicional (horario, ubicación y disertante). */
interface ExtraSessionBlock {
  readonly id?: number | undefined;
  readonly schedule: SessionScheduleValue;
  readonly instructor: InstructorSelectionValue;
  readonly facilityId: string;
  readonly customLocation: string;
  readonly modality: SessionModality;
}

const MODALITY_OPTIONS: SelectOption[] = [
  { value: 'IN_PERSON', label: 'Presencial' },
  { value: 'VIRTUAL', label: 'Virtual' },
];

function toModality(value: string): SessionModality {
  return value === 'VIRTUAL' ? 'VIRTUAL' : 'IN_PERSON';
}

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
    InstructorSelectorComponent,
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

  /** Programación existente cuando el modal se abre en modo edición; `null` para alta. */
  readonly session = input<AdminModuleSessionApiDto | null>(null);

  /** Sedes activas disponibles desde el catálogo de la API. */
  readonly facilities = input<readonly FacilityApiDto[]>([]);

  /** Indica si el rol actual puede ampliar el cupo por encima de la sede o quitar el límite. */
  readonly canExpandCapacity = input(true);

  /** Candidatos internos devueltos por la búsqueda de dirigentes activos. */
  readonly instructorCandidates = input<readonly InstructorCandidateOption[]>([]);

  /** Indica si la búsqueda de candidatos internos está en curso. */
  readonly searchingInstructors = input(false);

  /** Error de búsqueda de candidatos internos. */
  readonly instructorSearchError = input('');

  /** Error RFC 7807 de un intento de crear. */
  readonly saveError = input('');

  /** True mientras el POST está en curso. */
  readonly submitting = input(false);

  /** Cierre (cancelar, backdrop o Escape). */
  readonly closed = output<void>();

  /** Solicitud de búsqueda de candidatos internos. */
  readonly instructorSearchChange = output<string>();

  /** Draft válido para `POST .../sessions` o `PUT .../sessions/{id}`. */
  readonly saved = output<TrainingSessionDraft>();

  /** Solicitud de cancelación explícita desde el modo edición. */
  readonly cancelRequested = output<AdminModuleSessionApiDto>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly capacitySelector = viewChild(CapacitySelectorComponent);

  protected readonly minDate = signal<string>(boliviaIsoDate());
  protected readonly primaryScheduleId = signal<number | undefined>(undefined);
  protected readonly primaryScheduleModel = signal<SessionScheduleValue>({
    sessionDate: boliviaIsoDate(2),
    startTime: '08:30',
    endTime: '12:30',
  });
  protected readonly primaryInstructor = signal<InstructorSelectionValue>(
    createEmptyInstructorSelection(),
  );
  protected readonly primaryFacilityId = signal('');
  protected readonly primaryCustomLocation = signal('');
  protected readonly primaryModality = signal<SessionModality>('IN_PERSON');
  protected readonly modalityOptions = MODALITY_OPTIONS;

  protected readonly extraBlocks = signal<ExtraSessionBlock[]>([]);
  protected readonly isRegistrationOpen = signal(true);
  protected readonly capacity = signal<number | null>(null);
  protected readonly capacityInvalid = signal(false);
  protected readonly capacityManuallyEdited = signal(false);
  protected readonly timeError = signal('');

  protected readonly isEditMode = computed(() => this.session() !== null);

  protected readonly isLocked = computed(() => {
    const current = this.session();
    return current !== null && !isAdminSessionEditable(current);
  });

  protected readonly immutabilityReason = computed(() => {
    const current = this.session();
    return current ? sessionImmutabilityMessage(current) : '';
  });

  protected readonly facilityOptions = computed<SelectOption[]>(() =>
    this.facilities().map((facility) => ({
      value: String(facility.id),
      label:
        facility.capacity !== null
          ? `${facility.name} (cupo ref. ${facility.capacity})`
          : facility.name,
    })),
  );

  /** Primera sede seleccionada en orden de bloque (define el tope referencial). */
  protected readonly effectiveCapacityFacility = computed<FacilityApiDto | null>(() => {
    const candidateIds = [
      this.primaryFacilityId(),
      ...this.extraBlocks().map((block) => block.facilityId),
    ];
    for (const rawId of candidateIds) {
      const id = Number.parseInt(rawId, 10);
      if (!Number.isFinite(id)) {
        continue;
      }
      const match = this.facilities().find((item) => item.id === id);
      if (match) {
        return match;
      }
    }
    return null;
  });

  protected readonly capacityHint = computed(() => {
    const facility = this.effectiveCapacityFacility();
    if (!facility || facility.capacity === null) {
      return '';
    }
    return this.canExpandCapacity()
      ? `Capacidad referencial de la sede: ${facility.capacity} plazas (puedes ajustarla o dejarla sin límite).`
      : `Tope de la sede seleccionada: ${facility.capacity} plazas. Secretaría Distrital no puede superarlo ni dejarlo sin límite.`;
  });

  protected readonly capacityRestrictionError = computed(() => {
    if (this.canExpandCapacity()) {
      return '';
    }
    const facilityCap = this.effectiveCapacityFacility()?.capacity ?? null;
    if (facilityCap === null) {
      return '';
    }
    const current = this.capacity();
    if (current === null || current > facilityCap) {
      return `Secretaría Distrital no puede superar el tope de la sede (${facilityCap} plazas) ni dejar el cupo sin límite.`;
    }
    return '';
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      document.body.style.removeProperty('overflow');
    });

    effect(() => {
      if (!this.open()) {
        return;
      }
      const existing = this.session();
      this.minDate.set(boliviaIsoDate());
      this.timeError.set('');

      if (!existing) {
        this.primaryScheduleId.set(undefined);
        this.isRegistrationOpen.set(true);
        this.primaryFacilityId.set('');
        this.primaryCustomLocation.set('');
        this.primaryModality.set('IN_PERSON');
        this.capacity.set(null);
        this.capacityInvalid.set(false);
        this.capacityManuallyEdited.set(false);
        this.capacitySelector()?.reset(null);
        this.extraBlocks.set([]);
        this.primaryInstructor.set(createEmptyInstructorSelection());
        this.primaryScheduleModel.set({
          sessionDate: boliviaIsoDate(2),
          startTime: '08:30',
          endTime: '12:30',
        });
        return;
      }

      // Una sesión cancelada ya no se edita: el servidor la conserva aunque no se envíe.
      const scheduled = existing.schedules.filter((block) => block.status !== 'CANCELLED');
      const sorted = scheduled.sort(
        (a, b) =>
          a.partNumber - b.partNumber ||
          a.sessionDate.localeCompare(b.sessionDate) ||
          a.startTime.localeCompare(b.startTime),
      );
      const [first, ...rest] = sorted;
      this.isRegistrationOpen.set(existing.isRegistrationOpen);
      this.primaryFacilityId.set(toFacilityInput(first?.facilityId));
      this.primaryCustomLocation.set(first?.customLocation ?? '');
      this.primaryModality.set(first?.modality ?? 'IN_PERSON');
      this.capacity.set(existing.capacity);
      this.capacityInvalid.set(false);
      this.capacityManuallyEdited.set(true);
      this.capacitySelector()?.reset(existing.capacity);

      this.primaryScheduleId.set(first?.id);
      this.primaryScheduleModel.set(
        first
          ? {
              sessionDate: first.sessionDate,
              startTime: toTimeInput(first.startTime),
              endTime: toTimeInput(first.endTime),
            }
          : {
              sessionDate: boliviaIsoDate(2),
              startTime: '08:30',
              endTime: '12:30',
            },
      );
      this.primaryInstructor.set(toInstructorSelection(first?.instructor ?? null));
      this.extraBlocks.set(
        rest.map((block) => ({
          id: block.id,
          schedule: {
            sessionDate: block.sessionDate,
            startTime: toTimeInput(block.startTime),
            endTime: toTimeInput(block.endTime),
          },
          instructor: toInstructorSelection(block.instructor),
          facilityId: toFacilityInput(block.facilityId),
          customLocation: block.customLocation ?? '',
          modality: block.modality,
        })),
      );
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
    this.primaryScheduleModel.set(value);
  }

  /**
   * Actualiza el disertante del bloque principal.
   *
   * @param value - Selección de disertante interno o externo.
   */
  protected onPrimaryInstructorChange(value: InstructorSelectionValue): void {
    this.primaryInstructor.set(value);
  }

  /** Añade un segundo (o siguiente) bloque de horario con su propio disertante y ubicación. */
  protected addBlock(): void {
    const first = this.primaryScheduleModel();
    this.extraBlocks.update((blocks) => [
      ...blocks,
      {
        schedule: {
          sessionDate: first.sessionDate || boliviaIsoDate(2),
          startTime: '14:00',
          endTime: '18:00',
        },
        instructor: createEmptyInstructorSelection(),
        facilityId: this.primaryFacilityId(),
        customLocation: this.primaryCustomLocation(),
        modality: this.primaryModality(),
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
    this.syncCapacityAfterFacilityChange();
  }

  /**
   * Actualiza el horario de un bloque adicional desde el control compartido.
   *
   * @param index - Posición en `extraBlocks`.
   * @param value - Nuevo valor de fecha y rango horario.
   */
  protected updateExtra(index: number, value: SessionScheduleValue): void {
    this.extraBlocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? { ...block, schedule: value } : block)),
    );
  }

  /**
   * Actualiza el disertante de un bloque adicional.
   *
   * @param index - Posición en `extraBlocks`.
   * @param value - Nuevo valor de disertante.
   */
  protected updateExtraInstructor(index: number, value: InstructorSelectionValue): void {
    this.extraBlocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? { ...block, instructor: value } : block)),
    );
  }

  /**
   * Actualiza la sede de un bloque adicional.
   *
   * @param index - Posición en `extraBlocks`.
   * @param facilityId - Identificador de sede en texto o vacío.
   */
  protected updateExtraFacility(index: number, facilityId: string): void {
    this.extraBlocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? { ...block, facilityId } : block)),
    );
    this.syncCapacityAfterFacilityChange();
  }

  /**
   * Actualiza la ubicación libre o enlace de un bloque adicional.
   *
   * @param index - Posición en `extraBlocks`.
   * @param customLocation - Texto ingresado.
   */
  protected updateExtraCustomLocation(index: number, customLocation: string): void {
    this.extraBlocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? { ...block, customLocation } : block)),
    );
  }

  /**
   * Actualiza la modalidad de la sesión principal.
   *
   * @param value - Código elegido en el selector.
   */
  protected onPrimaryModalityChange(value: string): void {
    this.primaryModality.set(toModality(value));
  }

  /**
   * Actualiza la modalidad de una sesión adicional.
   *
   * @param index - Posición en `extraBlocks`.
   * @param value - Código elegido en el selector.
   */
  protected updateExtraModality(index: number, value: string): void {
    this.extraBlocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? { ...block, modality: toModality(value) } : block)),
    );
  }

  /** El usuario cerró el diálogo nativo. */
  protected onNativeClose(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  /** Emite la solicitud para cancelar la programación actualmente editada. */
  protected onRequestCancel(): void {
    const current = this.session();
    if (current && !this.isLocked()) {
      this.cancelRequested.emit(current);
    }
  }

  /**
   * Actualiza la sede del bloque principal y sugiere su cupo si aplica.
   *
   * @param facilityId - Identificador de sede en texto o vacío.
   */
  protected onPrimaryFacilityChange(facilityId: string): void {
    this.primaryFacilityId.set(facilityId);
    this.syncCapacityAfterFacilityChange();
  }

  /**
   * Actualiza la ubicación adicional o enlace virtual del bloque principal.
   *
   * @param value - Texto ingresado.
   */
  protected onPrimaryCustomLocationChange(value: string): void {
    this.primaryCustomLocation.set(value);
  }

  private syncCapacityAfterFacilityChange(): void {
    const facility = this.effectiveCapacityFacility();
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
   * Valida bloques completos, fechas no pasadas en `-04:00`, rangos horarios, lugar, cupo y disertantes,
   * y emite el draft.
   *
   * @param event - Submit.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isLocked()) {
      this.timeError.set(this.immutabilityReason());
      return;
    }

    const blocks: ExtraSessionBlock[] = [
      {
        ...(this.primaryScheduleId() !== undefined ? { id: this.primaryScheduleId() } : {}),
        schedule: this.primaryScheduleModel(),
        instructor: this.primaryInstructor(),
        facilityId: this.primaryFacilityId(),
        customLocation: this.primaryCustomLocation(),
        modality: this.primaryModality(),
      },
      ...this.extraBlocks(),
    ];

    const existingSession = this.session();
    const scheduleError = validateSchedules(blocks, existingSession?.schedules ?? []);
    if (scheduleError) {
      this.timeError.set(scheduleError);
      return;
    }

    const instructorError = validateInstructors(blocks.map((block) => block.instructor));
    if (instructorError) {
      this.timeError.set(instructorError);
      return;
    }

    if (blocks.some((block) => block.customLocation.trim().length > 200)) {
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

    const restrictionError = this.capacityRestrictionError();
    if (restrictionError) {
      this.timeError.set(restrictionError);
      return;
    }

    if (existingSession && capacity !== null && capacity < existingSession.enrolledCount) {
      this.timeError.set(
        `El cupo máximo (${capacity}) no puede ser menor a la cantidad actual de inscritos (${existingSession.enrolledCount}).`,
      );
      return;
    }

    this.timeError.set('');
    this.saved.emit({
      isRegistrationOpen: this.isRegistrationOpen(),
      capacity,
      schedules: blocks.map((block) => ({
        ...(block.id !== undefined ? { id: block.id } : {}),
        sessionDate: block.schedule.sessionDate,
        startTime: block.schedule.startTime,
        endTime: block.schedule.endTime,
        facilityId: parseOptionalFacilityId(block.facilityId),
        customLocation: block.customLocation.trim(),
        modality: block.modality,
        instructor: toWriteInstructorDto(block.instructor),
      })),
    });
  }
}

function validateSchedules(
  blocks: readonly ExtraSessionBlock[],
  originalSchedules: readonly AdminModuleScheduleApiDto[],
): string {
  const now = new Date();
  const originalById = new Map(originalSchedules.map((item) => [item.id, item]));
  let latestEndMs = -Infinity;

  for (const item of blocks) {
    const block = item.schedule;
    if (!block.sessionDate.trim() || !block.startTime.trim() || !block.endTime.trim()) {
      return 'Completa la fecha, hora de inicio y hora de fin en todos los bloques.';
    }
    if (block.endTime <= block.startTime) {
      return 'La hora de fin debe ser posterior a la de inicio.';
    }

    const original = item.id !== undefined ? originalById.get(item.id) : undefined;
    const timingUnchanged =
      original !== undefined &&
      original.sessionDate === block.sessionDate &&
      toTimeInput(original.startTime) === toTimeInput(block.startTime) &&
      toTimeInput(original.endTime) === toTimeInput(block.endTime);

    if (!timingUnchanged && isPastBoliviaSchedule(block.sessionDate, block.startTime, now)) {
      return 'No puedes programar una sesión en una fecha u hora pasada.';
    }

    const normalizedEnd = block.endTime.length === 5 ? `${block.endTime}:00` : block.endTime;
    const endMs = Date.parse(`${block.sessionDate}T${normalizedEnd}-04:00`);
    if (!Number.isNaN(endMs) && endMs > latestEndMs) {
      latestEndMs = endMs;
    }
  }

  if (latestEndMs <= now.getTime()) {
    return 'La última sesión debe finalizar en una fecha y hora posterior a la actual.';
  }
  return '';
}

function toTimeInput(value: string): string {
  return value.length >= 5 ? value.slice(0, 5) : value;
}

function toFacilityInput(facilityId: number | null | undefined): string {
  return facilityId !== null && facilityId !== undefined ? String(facilityId) : '';
}

function parseOptionalFacilityId(raw: string): number | null {
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function toInstructorSelection(
  instructor: AdminSessionInstructorApiDto | null,
): InstructorSelectionValue {
  if (!instructor) {
    return createEmptyInstructorSelection();
  }
  if (instructor.type === 'EXTERNAL') {
    return {
      type: 'EXTERNAL',
      userId: null,
      personId: null,
      selectedLabel: '',
      externalName: instructor.fullName,
      externalPhone: instructor.phone ?? '',
      externalInstitution: instructor.institution ?? '',
    };
  }
  return {
    type: 'INTERNAL',
    userId: instructor.userId,
    personId: instructor.personId,
    selectedLabel: instructor.fullName,
    externalName: '',
    externalPhone: '',
    externalInstitution: '',
  };
}

function validateInstructors(instructors: readonly InstructorSelectionValue[]): string {
  for (const instructor of instructors) {
    if (instructor.type === 'INTERNAL') {
      if (instructor.userId === null || instructor.personId === null) {
        return 'Selecciona un disertante interno con cuenta activa en cada sesión.';
      }
      continue;
    }

    if (!instructor.externalName.trim()) {
      return 'Ingresa el nombre completo del disertante externo en cada sesión.';
    }
    if (!instructor.externalPhone.trim()) {
      return 'Ingresa el teléfono del disertante externo en cada sesión.';
    }
  }
  return '';
}

function toWriteInstructorDto(
  value: InstructorSelectionValue,
): WriteTrainingModuleInstructorDto {
  if (value.type === 'INTERNAL') {
    return {
      type: 'INTERNAL',
      userId: value.userId,
      personId: value.personId,
    };
  }

  const institution = value.externalInstitution.trim();
  return {
    type: 'EXTERNAL',
    externalName: value.externalName.trim(),
    externalPhone: value.externalPhone.trim(),
    externalInstitution: institution.length > 0 ? institution : null,
  };
}
