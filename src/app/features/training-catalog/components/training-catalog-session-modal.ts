/**
 * Modal para programar módulo: fecha, horas y disertante (interno o externo)
 * sobre un módulo del catálogo de módulos.
 */
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { CheckboxComponent } from '@shared/components/form-controls/checkbox/checkbox.component';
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

import type {
  ConvocatoriaDraft,
  WriteTrainingModuleInstructorDto,
} from '../training-catalog.models';

/** Desfase horario fijo de Cochabamba (`America/La_Paz`, UTC-04:00). */
const BOLIVIA_OFFSET_MS = -4 * 60 * 60 * 1000;

/** Estado de un bloque adicional (horario + disertante). */
interface ExtraSessionBlock {
  readonly schedule: SessionScheduleValue;
  readonly instructor: InstructorSelectionValue;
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
    CheckboxComponent,
    InstructorSelectorComponent,
    SessionSchedulePickerComponent,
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

  /** Draft válido para `POST .../sessions`. */
  readonly saved = output<ConvocatoriaDraft>();

  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly minDate = signal<string>(boliviaIsoDate());
  protected readonly formModel = signal<SessionScheduleValue>({
    sessionDate: boliviaIsoDate(2),
    startTime: '08:30',
    endTime: '12:30',
  });
  protected readonly primaryInstructor = signal<InstructorSelectionValue>(
    createEmptyInstructorSelection(),
  );

  protected readonly extraBlocks = signal<ExtraSessionBlock[]>([]);
  protected readonly isRegistrationOpen = signal(true);
  protected readonly timeError = signal('');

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
      this.extraBlocks.set([]);
      this.primaryInstructor.set(createEmptyInstructorSelection());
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

  /**
   * Actualiza el disertante del bloque principal.
   *
   * @param value - Selección de disertante interno o externo.
   */
  protected onPrimaryInstructorChange(value: InstructorSelectionValue): void {
    this.primaryInstructor.set(value);
  }

  /** Añade un segundo (o siguiente) bloque de horario con su propio selector de disertante. */
  protected addBlock(): void {
    const first = this.formModel();
    this.extraBlocks.update((blocks) => [
      ...blocks,
      {
        schedule: {
          sessionDate: first.sessionDate || boliviaIsoDate(2),
          startTime: '14:00',
          endTime: '18:00',
        },
        instructor: createEmptyInstructorSelection(),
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

  /** El usuario cerró el diálogo nativo. */
  protected onNativeClose(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  /**
   * Valida bloques completos, fechas no pasadas en `-04:00`, rangos horarios y disertantes,
   * y emite el draft.
   *
   * @param event - Submit.
   */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    const blocks: ExtraSessionBlock[] = [
      { schedule: this.formModel(), instructor: this.primaryInstructor() },
      ...this.extraBlocks(),
    ];

    const scheduleError = validateSchedules(blocks.map((block) => block.schedule));
    if (scheduleError) {
      this.timeError.set(scheduleError);
      return;
    }

    const instructorError = validateInstructors(blocks.map((block) => block.instructor));
    if (instructorError) {
      this.timeError.set(instructorError);
      return;
    }

    this.timeError.set('');
    this.saved.emit({
      isRegistrationOpen: this.isRegistrationOpen(),
      schedules: blocks.map((block) => ({
        sessionDate: block.schedule.sessionDate,
        startTime: block.schedule.startTime,
        endTime: block.schedule.endTime,
        instructor: toWriteInstructorDto(block.instructor),
      })),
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
