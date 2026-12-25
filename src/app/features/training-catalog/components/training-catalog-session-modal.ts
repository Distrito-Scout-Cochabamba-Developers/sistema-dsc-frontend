/**
 * Modal para programar módulo: fecha, horas, lugar, cupo máximo opcional y disertante (interno o externo)
 * sobre un módulo del catálogo de módulos.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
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
  type InstructorSelectionErrors,
  type InstructorSelectionValue,
} from '@shared/components/form-controls/instructor-selector/instructor-selector.component';
import {
  SessionSchedulePickerComponent,
  type SessionScheduleErrors,
  type SessionScheduleValue,
} from '@shared/components/form-controls/session-schedule-picker/session-schedule-picker.component';
import { TextFieldComponent } from '@shared/components/form-controls/text-field/text-field.component';

import { FacilityFormDialog } from './facility-form-dialog';
import { ModulePicker } from './module-picker';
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

/** Sesión en edición: horario, lugar y disertante. */
interface SessionBlock {
  /** Identidad local estable al añadir o quitar sesiones. */
  readonly key: number;
  readonly id?: number | undefined;
  readonly schedule: SessionScheduleValue;
  readonly instructor: InstructorSelectionValue;
  readonly facilityId: string;
  readonly customLocation: string;
  readonly modality: SessionModality;
}

interface SessionBlockErrors {
  readonly schedule: SessionScheduleErrors;
  readonly instructor: InstructorSelectionErrors;
  readonly location: string;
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
    FacilityFormDialog,
    InstructorSelectorComponent,
    ModulePicker,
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
  private readonly injector = inject(Injector);

  /** Controla visibilidad del `<dialog>`. */
  readonly open = input(false);

  /** Módulo a programar; si falta en un alta, el formulario pide elegirlo. */
  readonly module = input<TrainingModuleApiDto | null>(null);

  /** Catálogo del que se elige el módulo. */
  readonly modules = input<readonly TrainingModuleApiDto[]>([]);

  /** Programación existente cuando el modal se abre en modo edición; `null` para alta. */
  readonly session = input<AdminModuleSessionApiDto | null>(null);

  /** Lugares registrados, también los desactivados. */
  readonly facilities = input<readonly FacilityApiDto[]>([]);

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

  /** Lugar registrado o reactivado desde este formulario. */
  readonly facilitySaved = output<FacilityApiDto>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly body = viewChild<ElementRef<HTMLElement>>('body');
  private readonly capacitySelector = viewChild(CapacitySelectorComponent);

  protected readonly chosenModule = signal<TrainingModuleApiDto | null>(null);
  protected readonly picksModule = computed(() => !this.session() && !this.module());
  private readonly target = computed(() => {
    const session = this.session();
    return session
      ? { id: session.trainingModuleId, name: session.moduleName }
      : (this.module() ?? this.chosenModule());
  });
  protected readonly moduleName = computed(() =>
    this.picksModule() ? '' : (this.target()?.name ?? ''),
  );
  protected readonly moduleError = computed(() =>
    this.attemptedAt() && !this.target() ? 'Elige el módulo que quieres programar.' : '',
  );

  protected readonly minDate = signal<string>(boliviaIsoDate());
  protected readonly modalityOptions = MODALITY_OPTIONS;
  protected readonly blocks = signal<readonly SessionBlock[]>([]);
  protected readonly isRegistrationOpen = signal(true);
  protected readonly capacity = signal<number | null>(null);
  protected readonly capacityInvalid = signal(false);
  protected readonly capacityManuallyEdited = signal(false);

  /** Momento del último intento de guardar; hasta entonces no se marcan errores. */
  private readonly attemptedAt = signal<Date | null>(null);
  protected readonly blockErrors = computed<readonly SessionBlockErrors[]>(() => {
    const now = this.attemptedAt();
    return now ? validateBlocks(this.blocks(), this.session()?.schedules ?? [], now) : [];
  });

  private nextBlockKey = 0;

  protected readonly isEditMode = computed(() => this.session() !== null);

  protected readonly isLocked = computed(() => {
    const current = this.session();
    return current !== null && !isAdminSessionEditable(current);
  });

  protected readonly immutabilityReason = computed(() => {
    const current = this.session();
    return current ? sessionImmutabilityMessage(current) : '';
  });

  /** Lugares registrados desde este formulario, hasta que el padre los incluya. */
  private readonly addedFacilities = signal<readonly FacilityApiDto[]>([]);
  protected readonly allFacilities = computed(() => {
    const known = this.facilities();
    const added = this.addedFacilities();
    return [...known.filter((item) => !added.some(({ id }) => id === item.id)), ...added].sort(
      (a, b) => a.name.localeCompare(b.name, 'es'),
    );
  });

  /** Sesión para la que se está registrando un lugar. */
  protected readonly addingFacilityFor = signal<number | null>(null);

  /** Lugares que la programación ya tenía: se ofrecen aunque estén desactivados. */
  private readonly savedFacilityIds = computed(
    () =>
      new Set(
        (this.session()?.schedules ?? [])
          .filter((block) => block.status !== 'CANCELLED' && block.facilityId !== null)
          .map((block) => String(block.facilityId)),
      ),
  );

  protected readonly facilityOptions = computed<SelectOption[]>(() =>
    this.allFacilities()
      .filter((facility) => facility.isActive || this.savedFacilityIds().has(String(facility.id)))
      .map((facility) => ({
        value: String(facility.id),
        label:
          facility.capacity !== null
            ? `${facility.name} (${facility.capacity} personas)`
            : facility.name,
      })),
  );

  /** Lugar con menos capacidad entre las sesiones: la inscripción las comprende todas. */
  protected readonly limitingFacility = computed(() => {
    const chosen = new Set(this.blocks().map((block) => block.facilityId));
    return this.allFacilities()
      .filter((facility) => chosen.has(String(facility.id)))
      .reduce<{ name: string; capacity: number } | null>(
        (smallest, { name, capacity }) =>
          capacity !== null && (!smallest || capacity < smallest.capacity)
            ? { name, capacity }
            : smallest,
        null,
      );
  });

  protected readonly capacityHint = computed(() => {
    const limit = this.limitingFacility();
    return limit ? `Hasta ${limit.capacity}, la capacidad de ${limit.name}.` : '';
  });

  /** Como en el servidor, el límite solo se exige si cambia el cupo o algún lugar. */
  private readonly enforcesLimit = computed(() => {
    const session = this.session();
    if (!session || this.capacity() !== session.capacity) {
      return true;
    }
    const chosen = new Set(this.blocks().flatMap(({ facilityId }) => facilityId || []));
    const saved = this.savedFacilityIds();
    return chosen.size !== saved.size || [...chosen].some((id) => !saved.has(id));
  });

  protected readonly capacityError = computed(() => {
    const capacity = this.capacity();
    const enrolled = this.session()?.enrolledCount ?? 0;
    if (capacity !== null && capacity < enrolled) {
      return `Ya hay ${enrolled} inscritos; el cupo no puede ser menor.`;
    }
    const limit = this.limitingFacility();
    if (!limit || !this.enforcesLimit() || (capacity !== null && capacity <= limit.capacity)) {
      return '';
    }
    return `En ${limit.name} caben ${limit.capacity} personas; indica un cupo de hasta ${limit.capacity}.`;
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
      this.attemptedAt.set(null);
      this.addingFacilityFor.set(null);
      this.chosenModule.set(null);
      this.isRegistrationOpen.set(existing?.isRegistrationOpen ?? true);
      this.capacity.set(existing?.capacity ?? null);
      this.capacityInvalid.set(false);
      this.capacityManuallyEdited.set(existing !== null);
      this.capacitySelector()?.reset(existing?.capacity ?? null);

      // Una sesión cancelada ya no se edita: el servidor la conserva aunque no se envíe.
      const scheduled = (existing?.schedules ?? [])
        .filter((block) => block.status !== 'CANCELLED')
        .sort(
          (a, b) =>
            a.partNumber - b.partNumber ||
            a.sessionDate.localeCompare(b.sessionDate) ||
            a.startTime.localeCompare(b.startTime),
        );
      this.blocks.set(
        scheduled.length > 0
          ? scheduled.map((block) => this.toBlock(block))
          : [this.createDefaultBlock()],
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
          const body = this.body()?.nativeElement;
          if (body) {
            body.scrollTop = 0;
          }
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
   * Prefijo de los `id` de una sesión.
   *
   * @param index - Posición de la sesión.
   */
  protected blockPrefix(index: number): string {
    return index === 0 ? 'session' : `extra-block-${index - 1}`;
  }

  /** Añade una sesión con el lugar y el disertante de la anterior. */
  protected addBlock(): void {
    this.blocks.update((blocks) => {
      const previous = blocks[blocks.length - 1] ?? this.createDefaultBlock();
      return [
        ...blocks,
        {
          ...previous,
          key: this.nextBlockKey++,
          id: undefined,
          schedule: {
            sessionDate: previous.schedule.sessionDate || boliviaIsoDate(2),
            startTime: '14:00',
            endTime: '18:00',
          },
        },
      ];
    });
  }

  /**
   * Quita una sesión.
   *
   * @param index - Posición de la sesión.
   */
  protected removeBlock(index: number): void {
    this.blocks.update((blocks) => blocks.filter((_, i) => i !== index));
    this.syncCapacityAfterFacilityChange();
  }

  /**
   * Actualiza la fecha y las horas de una sesión.
   *
   * @param index - Posición de la sesión.
   * @param schedule - Nueva fecha y rango horario.
   */
  protected onScheduleChange(index: number, schedule: SessionScheduleValue): void {
    this.patchBlock(index, { schedule });
  }

  /**
   * Actualiza el disertante de una sesión.
   *
   * @param index - Posición de la sesión.
   * @param instructor - Disertante interno o externo.
   */
  protected onInstructorChange(index: number, instructor: InstructorSelectionValue): void {
    this.patchBlock(index, { instructor });
  }

  /**
   * Cambia la modalidad; el lugar y el enlace no se conservan porque no significan lo mismo.
   *
   * @param index - Posición de la sesión.
   * @param value - Código elegido en el selector.
   */
  protected onModalityChange(index: number, value: string): void {
    this.patchBlock(index, { modality: toModality(value), facilityId: '', customLocation: '' });
    this.syncCapacityAfterFacilityChange();
  }

  /**
   * Actualiza el lugar y sugiere su capacidad como cupo.
   *
   * @param index - Posición de la sesión.
   * @param facilityId - Identificador del lugar en texto o vacío.
   */
  protected onFacilityChange(index: number, facilityId: string): void {
    this.patchBlock(index, { facilityId });
    this.syncCapacityAfterFacilityChange();
  }

  /**
   * Actualiza los detalles del lugar o el enlace.
   *
   * @param index - Posición de la sesión.
   * @param customLocation - Texto ingresado.
   */
  protected onCustomLocationChange(index: number, customLocation: string): void {
    this.patchBlock(index, { customLocation });
  }

  /**
   * Los detalles acompañan a un lugar elegido; también se muestran si ya había texto guardado.
   *
   * @param block - Sesión evaluada.
   */
  protected showsDetails(block: SessionBlock): boolean {
    return block.modality === 'VIRTUAL' || block.facilityId !== '' || block.customLocation !== '';
  }

  /**
   * Elige el lugar recién registrado en la sesión desde la que se pidió.
   *
   * @param facility - Lugar guardado.
   */
  protected onFacilitySaved(facility: FacilityApiDto): void {
    const index = this.addingFacilityFor();
    this.addingFacilityFor.set(null);
    this.addedFacilities.update((items) => [
      ...items.filter((item) => item.id !== facility.id),
      facility,
    ]);
    this.facilitySaved.emit(facility);
    if (index !== null) {
      this.onFacilityChange(index, String(facility.id));
    }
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

  private patchBlock(index: number, changes: Partial<SessionBlock>): void {
    this.blocks.update((blocks) =>
      blocks.map((block, i) => (i === index ? { ...block, ...changes } : block)),
    );
  }

  private createDefaultBlock(): SessionBlock {
    return {
      key: this.nextBlockKey++,
      schedule: { sessionDate: boliviaIsoDate(2), startTime: '08:30', endTime: '12:30' },
      instructor: createEmptyInstructorSelection(),
      facilityId: '',
      customLocation: '',
      modality: 'IN_PERSON',
    };
  }

  private toBlock(schedule: AdminModuleScheduleApiDto): SessionBlock {
    return {
      key: this.nextBlockKey++,
      id: schedule.id,
      schedule: {
        sessionDate: schedule.sessionDate,
        startTime: toTimeInput(schedule.startTime),
        endTime: toTimeInput(schedule.endTime),
      },
      instructor: toInstructorSelection(schedule.instructor),
      facilityId: schedule.modality === 'VIRTUAL' ? '' : toFacilityInput(schedule.facilityId),
      customLocation: schedule.customLocation ?? '',
      modality: schedule.modality,
    };
  }

  private syncCapacityAfterFacilityChange(): void {
    const limit = this.limitingFacility()?.capacity ?? null;
    const current = this.capacity();
    const exceeds = limit !== null && (current === null || current > limit);
    if (this.capacityManuallyEdited() && !exceeds) {
      return;
    }
    this.capacity.set(limit);
    this.capacitySelector()?.reset(limit);
    this.capacityInvalid.set(false);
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
   * @param invalid - `true` cuando el cupo no es un entero mayor o igual a 0.
   */
  protected onCapacityInvalidChange(invalid: boolean): void {
    this.capacityInvalid.set(invalid);
  }

  /**
   * Emite el borrador si es válido; si no, marca cada campo con su error y enfoca el primero.
   *
   * @param event - Submit.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    if (this.isLocked()) {
      return;
    }

    this.attemptedAt.set(new Date());
    const module = this.target();
    if (
      !module ||
      this.blockErrors().some(hasErrors) ||
      this.capacityInvalid() ||
      this.capacityError()
    ) {
      afterNextRender(
        () => {
          const field = this.body()?.nativeElement.querySelector<HTMLElement>(
            '[aria-invalid="true"]',
          );
          field?.focus();
          // Centrado, para que el mensaje bajo el campo no quede tras los botones.
          field?.scrollIntoView?.({ block: 'center' });
        },
        { injector: this.injector },
      );
      return;
    }

    const blocks = this.blocks();
    const capacity = this.capacity();
    this.saved.emit({
      module: { id: module.id, name: module.name },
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

function validateBlocks(
  blocks: readonly SessionBlock[],
  originalSchedules: readonly AdminModuleScheduleApiDto[],
  now: Date,
): SessionBlockErrors[] {
  const originalById = new Map(originalSchedules.map((item) => [item.id, item]));
  const errors = blocks.map((block) => ({
    schedule: validateSchedule(
      block.schedule,
      block.id !== undefined ? originalById.get(block.id) : undefined,
      now,
    ),
    instructor: validateInstructor(block.instructor),
    location: block.customLocation.trim().length > 200 ? 'Usa como máximo 200 caracteres.' : '',
  }));

  const allEnded = blocks.every(({ schedule }) =>
    isPastBoliviaSchedule(schedule.sessionDate, schedule.endTime, now),
  );
  const last = errors[errors.length - 1];
  if (last && allEnded && !errors.some(hasErrors)) {
    last.schedule = { date: 'La última sesión ya terminó; elige una fecha futura.' };
  }
  return errors;
}

function hasErrors({ schedule, instructor, location }: SessionBlockErrors): boolean {
  return [...Object.values(schedule), ...Object.values(instructor), location].some(Boolean);
}

function validateSchedule(
  { sessionDate, startTime, endTime }: SessionScheduleValue,
  original: AdminModuleScheduleApiDto | undefined,
  now: Date,
): SessionScheduleErrors {
  if (!sessionDate || !startTime || !endTime) {
    return {
      ...(sessionDate ? {} : { date: 'Elige la fecha.' }),
      ...(startTime ? {} : { start: 'Elige la hora de inicio.' }),
      ...(endTime || !startTime ? {} : { end: 'Elige la hora de fin.' }),
    };
  }
  if (endTime <= startTime) {
    return { end: 'Debe ser después de la hora de inicio.' };
  }

  const unchanged =
    original !== undefined &&
    original.sessionDate === sessionDate &&
    toTimeInput(original.startTime) === startTime &&
    toTimeInput(original.endTime) === endTime;
  if (unchanged || !isPastBoliviaSchedule(sessionDate, startTime, now)) {
    return {};
  }
  return sessionDate < boliviaIsoDate(0, now)
    ? { date: 'Esta fecha ya pasó.' }
    : { start: 'Esta hora ya pasó.' };
}

function validateInstructor(instructor: InstructorSelectionValue): InstructorSelectionErrors {
  if (instructor.type === 'INTERNAL') {
    return instructor.userId === null || instructor.personId === null
      ? { search: 'Busca y elige un disertante de la lista.' }
      : {};
  }
  return {
    ...(instructor.externalName.trim() ? {} : { name: 'Escribe el nombre del disertante.' }),
    ...(instructor.externalPhone.trim() ? {} : { phone: 'Escribe su teléfono.' }),
  };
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
