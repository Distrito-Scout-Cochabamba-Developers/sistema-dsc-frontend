import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { EmptyStateComponent } from '@shared/components/feedback/empty-state/empty-state.component';
import { ErrorNotice } from '@shared/components/feedback/error-notice/error-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { ReasonDialogComponent } from '@shared/components/overlays/reason-dialog/reason-dialog';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';

import {
  bookletErrorMessage,
  isBookletConflictError,
  isBookletForbiddenError,
  isMissingLeaderError,
} from './booklet.errors';
import type { AdvisoryDto, BookletDto, BookletStartBlockedReason } from './booklet.models';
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
  return isMissingLeaderError(error)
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
 * Admite `?cuadernillo={id}` para destacar uno cuando hay varios.
 */
@Component({
  selector: 'app-my-booklet-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdvisorPicker,
    BookletCard,
    ButtonComponent,
    EmptyStateComponent,
    ErrorNotice,
    ReasonDialogComponent,
    SkeletonComponent,
    StateCard,
  ],
  templateUrl: './my-booklet-page.html',
})
export class MyBookletPage {
  /** Cuadernillo a destacar y llevar a la vista, desde `?cuadernillo=id`. */
  readonly cuadernillo = input<string>();

  private readonly service = inject(BookletService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly resource = refreshableResource({ stream: () => this.service.getMyBooklets() });

  /** El dirigente está eligiendo asesor para iniciar un cuadernillo nuevo. */
  protected readonly choosingAdvisor = signal(false);

  /** Cuadernillo existente para el que el dirigente está eligiendo otro asesor. */
  protected readonly reassigningBooklet = signal<BookletDto | null>(null);

  /** Vínculo activo que el dirigente pidió terminar (abre el diálogo de motivo opcional). */
  protected readonly terminatingAdvisory = signal<AdvisoryDto | null>(null);

  /** Envío en curso de la acción de terminar vínculo. */
  protected readonly terminating = signal(false);
  protected readonly terminateError = signal('');

  /** Datos cargados; se conservan durante una recarga. */
  protected readonly data = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  /** Cuadernillo destacado que está en la lista. */
  protected readonly highlightedId = computed(
    () => this.data()?.booklets.find(({ id }) => `${id}` === this.cuadernillo())?.id ?? null,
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

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect(() => {
      const id = this.highlightedId();
      if (id !== null) {
        // jsdom no implementa `scrollIntoView()`.
        host.querySelector(`[data-booklet-id="${id}"]`)?.scrollIntoView?.({ block: 'start' });
      }
    });
  }

  /** Vuelve a pedir el estado al backend. */
  protected reload(): void {
    this.resource.reload();
  }

  protected openStartPicker(): void {
    this.reassigningBooklet.set(null);
    this.choosingAdvisor.set(true);
  }

  protected openReassignPicker(booklet: BookletDto): void {
    this.choosingAdvisor.set(false);
    this.reassigningBooklet.set(booklet);
  }

  protected onStartChanged(): void {
    this.choosingAdvisor.set(false);
    this.reassigningBooklet.set(null);
    this.reload();
  }

  protected requestTerminate(advisory: AdvisoryDto): void {
    this.terminatingAdvisory.set(advisory);
  }

  protected closeTerminateDialog(): void {
    if (!this.terminating()) {
      this.terminatingAdvisory.set(null);
      this.terminateError.set('');
    }
  }

  protected confirmTerminate(reason: string): void {
    const advisory = this.terminatingAdvisory();
    if (!advisory || this.terminating()) {
      return;
    }
    this.terminating.set(true);
    this.terminateError.set('');
    this.service
      .terminateAdvisory(advisory.id, reason)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.terminating.set(false);
          this.terminatingAdvisory.set(null);
          this.toasts.success(`Vínculo con ${advisory.advisor.fullName} terminado.`);
          this.reload();
        },
        error: (error: unknown) => {
          this.terminating.set(false);
          const message = bookletErrorMessage(
            error,
            'No se pudo terminar el vínculo. Inténtalo de nuevo.',
          );
          if (isBookletConflictError(error) || isBookletForbiddenError(error)) {
            this.toasts.error(message);
            this.terminatingAdvisory.set(null);
            this.reload();
            return;
          }
          this.terminateError.set(message);
        },
      });
  }
}
