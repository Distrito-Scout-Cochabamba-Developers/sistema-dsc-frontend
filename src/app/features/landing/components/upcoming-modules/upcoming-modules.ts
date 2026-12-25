import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideAward, lucideCalendar, lucideCircleCheck, lucideMapPin } from '@ng-icons/lucide';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import {
  BadgeComponent,
  type BadgeColor,
} from '@shared/components/ui-elements/badge/badge.component';

import { type HomeSessionState, sessionDates, sessionState } from '../../home-session';
import type { HomeCatalogItem, HomeSession } from '../../home.models';

const SPANISH_LIST = new Intl.ListFormat('es', { type: 'conjunction' });

const BADGES: Readonly<
  Record<HomeSessionState, { readonly label: string; readonly color: BadgeColor }>
> = {
  enrolled: { label: 'Inscrito', color: 'primary' },
  open: { label: 'Disponible', color: 'success' },
  full: { label: 'Cupo lleno', color: 'warning' },
  closed: { label: 'Inscripción cerrada', color: 'default' },
};

/** Qué significa el módulo para los niveles de la persona. */
interface ModuleRequirement {
  readonly kind: 'approved' | 'own' | 'other';
  readonly levels: string;
  readonly several: boolean;
}

function joinNames(items: readonly HomeCatalogItem[]): string {
  return SPANISH_LIST.format(items.map(({ name }) => name));
}

function trainingLines(session: HomeSession): readonly HomeCatalogItem[] {
  if (session.lines?.length) {
    return session.lines;
  }
  return session.moduleTypeCode
    ? [{ code: session.moduleTypeCode, name: session.moduleTypeName ?? '' }]
    : [];
}

function seatsLabel({ remainingSeats }: HomeSession): string {
  if (!remainingSeats) {
    return '';
  }
  return remainingSeats === 1 ? 'Queda 1 cupo' : `Quedan ${remainingSeats} cupos`;
}

/**
 * Lista de programaciones con lo necesario para decidir la inscripción (presentational).
 *
 * @remarks
 * Se ordena según el ancho de su contenedor, no el de la pantalla: en una columna estrecha, la
 * acción pasa debajo de los datos.
 */
@Component({
  selector: 'app-upcoming-modules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BadgeComponent, ButtonComponent, NgIcon],
  providers: [provideIcons({ lucideAward, lucideCalendar, lucideCircleCheck, lucideMapPin })],
  host: { class: '@container block' },
  templateUrl: './upcoming-modules.html',
})
export class UpcomingModules {
  /** Programaciones a mostrar, ya ordenadas. */
  readonly sessions = input.required<readonly HomeSession[]>();

  /** Si se ofrece inscribirse y cancelar la inscripción; sin sesión solo se informa la disponibilidad. */
  readonly canEnroll = input(false);

  /** Ids de las programaciones con una inscripción o cancelación en curso. */
  readonly pending = input<ReadonlySet<number>>(new Set());

  /** Códigos de los niveles que la persona busca obtener. */
  readonly levels = input<ReadonlySet<string>>(new Set());

  /** Ids de los módulos que la persona aprobó y puede presentar hoy. */
  readonly approved = input<ReadonlySet<number>>(new Set());

  /** Programación en la que la persona pide inscribirse. */
  readonly enroll = output<HomeSession>();

  /** Programación cuya inscripción la persona pide cancelar. */
  readonly cancelEnrollment = output<HomeSession>();

  private readonly items = viewChildren<ElementRef<HTMLElement>>('item');

  protected readonly badges = BADGES;

  protected readonly rows = computed(() =>
    this.sessions().map((session) => {
      const state = sessionState(session);
      return {
        session,
        state,
        lines: trainingLines(session),
        requirement: this.requirement(session),
        dates: sessionDates(session),
        seats: state === 'open' ? seatsLabel(session) : '',
      };
    }),
  );

  /**
   * Lleva el foco a la fila de una programación, cuando su acción ya no está.
   *
   * @param sessionId - Id de la programación.
   */
  focusRow(sessionId: number): void {
    const index = this.rows().findIndex(({ session }) => session.id === sessionId);
    this.items()[index]?.nativeElement.focus({ preventScroll: true });
  }

  /** El botón se deshabilita y luego desaparece: el foco pasa a su fila para no perderse. */
  protected requestEnrollment(session: HomeSession, row: HTMLElement): void {
    row.focus({ preventScroll: true });
    this.enroll.emit(session);
  }

  private requirement(session: HomeSession): ModuleRequirement | null {
    if (this.approved().has(Number(session.moduleCode))) {
      return { kind: 'approved', levels: '', several: false };
    }
    const mandatory = session.mandatoryLevels ?? [];
    const own = mandatory.filter(({ code }) => this.levels().has(code));
    const shown = own.length > 0 ? own : mandatory;
    return shown.length > 0
      ? {
          kind: own.length > 0 ? 'own' : 'other',
          levels: joinNames(shown),
          several: shown.length > 1,
        }
      : null;
  }
}
