/**
 * Confirmación de inscripción a una programación. Modal nativo `showModal`.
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
  viewChild,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  enrolledLabel,
  joinNames,
  programmingInstructors,
  programmingLines,
  seatsLabel,
} from '@shared/components/module-card/module-programming';
import { OutdatedNotice } from '@shared/components/feedback/outdated-notice/outdated-notice';
import { TrainingLines } from '@shared/components/module-card/training-lines';
import { SummaryList, type SummaryItem } from '@shared/components/summary-list';
import { InstructorBadgeComponent } from '@shared/components/ui-elements/instructor-badge/instructor-badge.component';
import { sessionWhen } from '@shared/utils/session-when';

import type { CalendarSessionApiDto } from '../training-calendar.models';

@Component({
  selector: 'app-training-calendar-enroll-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, InstructorBadgeComponent, OutdatedNotice, SummaryList, TrainingLines],
  templateUrl: './training-calendar-enroll-dialog.html',
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class TrainingCalendarEnrollDialog {
  private readonly destroyRef = inject(DestroyRef);

  /** Controla visibilidad del `<dialog>`. */
  readonly open = input(false);

  /** Sesión a confirmar. */
  readonly session = input<CalendarSessionApiDto | null>(null);

  /** Hay JWT; si no, el CTA pide login. */
  readonly authenticated = input(false);

  /** Motivo por el que no se completó la inscripción. */
  readonly enrollError = input('');

  /** True mientras POST está en curso. */
  readonly submitting = input(false);

  /** Falta verificar la programación: no se puede confirmar. */
  readonly blocked = input(false);

  /** Hay una actualización de las programaciones en curso. */
  readonly reading = input(false);

  /** La actualización falló: los datos a la vista pueden no ser los vigentes. */
  readonly outdated = input(false);

  /** Cierre (cancelar, backdrop o Escape). */
  readonly closed = output<void>();

  /** El dirigente confirmó la inscripción. */
  readonly confirmed = output<void>();

  /** El visitante debe autenticarse. */
  readonly loginRequested = output<void>();

  /** La persona pide volver a actualizar los datos. */
  readonly refreshRequested = output<void>();

  private readonly reason = viewChild<ElementRef<HTMLElement>>('reason');
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  /** Se está verificando la programación. */
  protected readonly updating = computed(() => this.blocked() && this.reading());

  protected readonly assignedInstructors = computed(() => {
    const session = this.session();
    return session ? programmingInstructors(session) : [];
  });

  protected readonly lines = computed(() => {
    const session = this.session();
    return session ? programmingLines(session) : [];
  });

  protected readonly summaryItems = computed<readonly SummaryItem[]>(() => {
    const session = this.session();
    if (!session) {
      return [];
    }

    const mandatoryLevels = joinNames(session.mandatoryLevels ?? []);
    const seats = seatsLabel(session);
    const items: SummaryItem[] = [
      { label: 'Módulo', value: session.moduleName },
      ...(mandatoryLevels ? [{ label: 'Obligatorio para', value: mandatoryLevels }] : []),
      { label: 'Cuándo', value: sessionWhen(session) },
      ...(session.location ? [{ label: 'Lugar', value: session.location }] : []),
      ...(seats ? [{ label: 'Cupos', value: seats }] : []),
      { label: 'Inscritos', value: enrolledLabel(session) },
    ];

    return items;
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      document.body.style.removeProperty('overflow');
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

  /** Lleva el foco al motivo, cuando la acción que lo tenía se deshabilitó o desapareció. */
  focusReason(): void {
    this.reason()?.nativeElement.focus();
  }

  /** El usuario cerró el diálogo nativo. */
  protected onNativeClose(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
