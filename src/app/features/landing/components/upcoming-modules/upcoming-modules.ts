import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  viewChildren,
} from '@angular/core';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { ModuleCard } from '@shared/components/module-card/module-card';
import {
  canCancelEnrollment,
  programmingState,
} from '@shared/components/module-card/module-programming';
import { ProgrammingStatus } from '@shared/components/module-card/programming-status';
import { sessionWhen } from '@shared/utils/session-when';

import type { HomeSession } from '../../home.models';

/** Lista de programaciones en versión minimalista, con su inscripción (presentational). */
@Component({
  selector: 'app-upcoming-modules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ButtonComponent, ModuleCard, ProgrammingStatus],
  host: { class: 'block' },
  templateUrl: './upcoming-modules.html',
})
export class UpcomingModules {
  /** Programaciones a mostrar, ya ordenadas. */
  readonly sessions = input.required<readonly HomeSession[]>();

  /** Si se ofrece inscribirse y cancelar la inscripción; sin sesión solo se informa la disponibilidad. */
  readonly canEnroll = input(false);

  /** Ids de las programaciones con una inscripción o cancelación en curso. */
  readonly pending = input<ReadonlySet<number>>(new Set());

  /** Ids de las programaciones sin acciones hasta que lleguen sus datos vigentes. */
  readonly unverified = input<ReadonlySet<number>>(new Set());

  /** Códigos de los niveles que la persona busca obtener. */
  readonly levels = input<ReadonlySet<string>>(new Set());

  /** Ids de los módulos que la persona aprobó y puede presentar hoy. */
  readonly approved = input<ReadonlySet<number>>(new Set());

  /** Programación en la que la persona pide inscribirse. */
  readonly enroll = output<HomeSession>();

  /** Programación cuya inscripción la persona pide cancelar. */
  readonly cancelEnrollment = output<HomeSession>();

  private readonly items = viewChildren<ElementRef<HTMLElement>>('item');

  protected readonly rows = computed(() =>
    this.sessions().map((session) => ({
      session,
      state: programmingState(session),
      canCancel: canCancelEnrollment(session),
      name: `${session.moduleName}, ${sessionWhen(session)[0]}`,
    })),
  );

  /**
   * Lleva el foco a la fila de una programación, cuando su acción ya no está.
   *
   * @param sessionId - Id de la programación.
   * @returns `false` si la programación no está a la vista.
   */
  focusRow(sessionId: number): boolean {
    const index = this.rows().findIndex(({ session }) => session.id === sessionId);
    this.items()[index]?.nativeElement.focus({ preventScroll: true });
    return index >= 0;
  }

  /** El botón se deshabilita y luego desaparece: el foco pasa a su fila para no perderse. */
  protected requestEnrollment(session: HomeSession, row: HTMLElement): void {
    row.focus({ preventScroll: true });
    this.enroll.emit(session);
  }
}
