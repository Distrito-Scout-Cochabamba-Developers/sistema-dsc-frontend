import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';

import { BookletForbiddenError, bookletErrorMessage } from './booklet.errors';
import type { BookletStartBlockedReason } from './booklet.models';
import { AdvisorPicker } from './components/advisor-picker/advisor-picker';
import { BookletCard } from './components/booklet-card/booklet-card';
import { BookletService } from './services/booklet.service';

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

/** Explicación de por qué no se puede iniciar un cuadernillo. */
interface BlockedStart {
  readonly reason: BookletStartBlockedReason;
  readonly title: string;
  readonly message: string;
}

const BLOCKED_START: Readonly<Record<BookletStartBlockedReason, Omit<BlockedStart, 'reason'>>> = {
  LEVEL_COMPLETED: {
    title: 'Ya tienes el nivel IM III',
    message: 'Completaste los niveles que se obtienen con un cuadernillo, así que no puedes iniciar otro.',
  },
  THIRD_SUBMISSION_REQUIRED: {
    title: 'Todavía no puedes iniciar el cuadernillo IM III',
    message: 'Primero debe hacerse el tercer envío de tu cuadernillo IM I-II.',
  },
  BOOKLET_ACTIVE: {
    title: 'No puedes iniciar otro cuadernillo',
    message: 'Ya tienes un cuadernillo activo. Podrás iniciar otro cuando este termine.',
  },
};

function toLoadFailure(error: unknown): LoadFailure {
  return error instanceof BookletForbiddenError
    ? {
        title: 'Tu cuenta no tiene un dirigente asociado',
        message: 'Pide a la Secretaría Distrital que vincule tu cuenta con tu registro de dirigente.',
        variant: 'info',
        retryable: false,
      }
    : {
        title: 'No se pudo cargar tu cuadernillo',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/**
 * "Mi cuadernillo": estado de los cuadernillos del dirigente autenticado e inicio de uno nuevo.
 * El nivel lo decide la API; si no puede iniciar, la pantalla explica el motivo.
 */
@Component({
  selector: 'app-my-booklet-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdvisorPicker,
    BookletCard,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    StateCard,
  ],
  templateUrl: './my-booklet-page.html',
})
export class MyBookletPage {
  private readonly service = inject(BookletService);

  protected readonly resource = rxResource({ stream: () => this.service.getMyBooklets() });

  /** El dirigente está eligiendo asesor. */
  protected readonly choosingAdvisor = signal(false);

  /** Datos cargados; se conservan durante una recarga. */
  protected readonly data = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  /** Nivel del cuadernillo que puede iniciar; `null` si no puede. */
  protected readonly startLevel = computed(() => {
    const start = this.data()?.start;
    return start?.canStart ? (start.levelName ?? start.levelCode ?? '') : null;
  });

  protected readonly blocked = computed<BlockedStart | null>(() => {
    const reason = this.data()?.start.blockedReason;
    return reason ? { reason, ...BLOCKED_START[reason] } : null;
  });

  /** Vuelve a pedir el estado al backend. */
  protected reload(): void {
    this.resource.reload();
  }

  protected onStartChanged(): void {
    this.choosingAdvisor.set(false);
    this.reload();
  }
}
