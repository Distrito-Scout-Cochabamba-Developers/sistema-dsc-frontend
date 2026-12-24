import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';

import { BadgeComponent } from '../../ui-elements/badge/badge.component';

/**
 * Tipo de inscrito en la lista: el que tenía al inscribirse.
 */
export type AttendanceChecklistAttendeeType =
  | 'LEADER'
  | 'ROVER'
  | 'ROVER_WITHOUT_ACCOUNT'
  | 'UNKNOWN';

const TYPE_LABELS: Record<AttendanceChecklistAttendeeType, string> = {
  LEADER: 'Dirigente',
  ROVER: 'Rover',
  ROVER_WITHOUT_ACCOUNT: 'Rover sin cuenta',
  UNKNOWN: 'Condición sin registrar',
};

/**
 * Inscrito que se muestra en `app-attendance-checklist`.
 *
 * @remarks
 * El padre arma `fullName` y `ci` (número y extensión) ya listos para mostrar;
 * `id` identifica al inscrito en el estado emitido (por ejemplo, la inscripción).
 */
export interface AttendanceChecklistAttendee {
  readonly id: number;
  readonly fullName: string;
  readonly ci: string;
  readonly type: AttendanceChecklistAttendeeType;
  readonly present: boolean;
}

/**
 * Lista táctil de inscritos con check de asistencia, botón para marcar o desmarcar a todos
 * y contador de presentes sobre el total. Pensada para celular: cada fila mide al menos 44px.
 *
 * @remarks
 * Componente dumb: no guarda nada. Copia `attendees` en un estado local que se reinicia cuando
 * el padre entrega otra lista, y emite `attendanceChange` con el estado completo tras cada cambio.
 * Con `readonly` muestra la asistencia sin controles editables.
 *
 * @example
 * <app-attendance-checklist [attendees]="attendees()" [readonly]="isRecorded()"
 *   (attendanceChange)="draft.set($event)" />
 */
@Component({
  selector: 'app-attendance-checklist',
  imports: [NgTemplateOutlet, BadgeComponent],
  templateUrl: './attendance-checklist.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class AttendanceChecklistComponent {
  /** Inscritos a mostrar, en el orden en que se listan. */
  readonly attendees = input.required<readonly AttendanceChecklistAttendee[]>();

  /** Muestra la asistencia sin permitir cambios. */
  readonly readonly = input(false);

  /** Nombre accesible de la lista. */
  readonly ariaLabel = input('Lista de asistencia');

  /** Emite el estado completo de la lista cada vez que cambia una asistencia. */
  readonly attendanceChange = output<AttendanceChecklistAttendee[]>();

  /** Etiqueta visible del tipo de inscrito. */
  protected typeLabel(attendee: AttendanceChecklistAttendee): string {
    return TYPE_LABELS[attendee.type];
  }

  /** Estado local editable, reiniciado con cada nueva lista de entrada. */
  protected readonly state = linkedSignal(() => this.attendees().map((attendee) => ({ ...attendee })));

  /** Cantidad de inscritos marcados como presentes. */
  protected readonly presentCount = computed(() => this.state().filter((attendee) => attendee.present).length);

  /** Indica si todos los inscritos están presentes. */
  protected readonly allPresent = computed(() => this.state().length > 0 && this.presentCount() === this.state().length);

  /**
   * Cambia la asistencia de un inscrito según su casilla y emite el estado completo.
   *
   * @param id - Identificador del inscrito.
   * @param event - Evento `change` de la casilla.
   */
  protected onCheckboxChange(id: number, event: Event): void {
    const present = (event.target as HTMLInputElement).checked;
    this.update(this.state().map((attendee) => (attendee.id === id ? { ...attendee, present } : attendee)));
  }

  /** Marca a todos presentes o, si ya lo están, los desmarca a todos. */
  protected toggleAll(): void {
    const present = !this.allPresent();
    this.update(this.state().map((attendee) => ({ ...attendee, present })));
  }

  private update(next: AttendanceChecklistAttendee[]): void {
    this.state.set(next);
    this.attendanceChange.emit(next.map((attendee) => ({ ...attendee })));
  }
}
