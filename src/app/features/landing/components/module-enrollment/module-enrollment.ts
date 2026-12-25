import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { problemDetailMessage } from '@core/utils/http-error.utils';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { CancelEnrollmentDialog } from '@shared/components/overlays/cancel-enrollment-dialog/cancel-enrollment-dialog';

import { type HomeSessionGroup, homeSessions, sessionDates } from '../../home-session';
import type { HomeSession } from '../../home.models';
import { HomeService } from '../../services/home.service';
import { UpcomingModules } from '../upcoming-modules/upcoming-modules';

const MAX_OTHER_SESSIONS = 4;

/** Próximos módulos de la portada con sesión: inscripción en un clic y cancelación con confirmación. */
@Component({
  selector: 'app-module-enrollment',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ButtonComponent,
    CancelEnrollmentDialog,
    RouterLink,
    SkeletonComponent,
    UpcomingModules,
  ],
  host: { class: 'block' },
  template: `
    <section
      class="rounded-2xl border border-dsc-border bg-dsc-background p-5"
      aria-labelledby="inicio-modulos"
    >
      <div class="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="inicio-modulos" class="m-0 text-lg font-bold text-dsc-text">Próximos módulos</h2>
        <a
          data-testid="home-calendar-link"
          routerLink="/calendario"
          class="inline-flex min-h-11 items-center text-sm font-semibold text-dsc-primary-hover no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dsc-primary"
          >Ver calendario</a
        >
      </div>
      @if (waiting() || (sessions.isLoading() && !sessions.hasValue())) {
        <app-skeleton class="mt-3" [lines]="4" label="Cargando los próximos módulos" />
      } @else if (sessions.error()) {
        <p role="alert" data-testid="home-sessions-error" class="mt-3 mb-3 text-sm text-dsc-danger">
          No se pudieron cargar los módulos.
        </p>
        <app-button variant="outline" size="sm" (clicked)="sessions.reload()"
          >Reintentar</app-button
        >
      } @else if (shown().length > 0) {
        <app-upcoming-modules
          class="-mb-5"
          [sessions]="shown()"
          [canEnroll]="true"
          [pending]="pending()"
          [levels]="levels()"
          [approved]="approved()"
          (enroll)="enroll($event)"
          (cancelEnrollment)="toCancel.set($event)"
        />
      } @else {
        <p data-testid="home-sessions-empty" class="mt-3 mb-0 text-sm text-dsc-muted">
          Todavía no hay módulos programados.
        </p>
      }
    </section>

    <app-cancel-enrollment-dialog
      [open]="toCancel() !== null"
      [moduleName]="toCancel()?.moduleName ?? ''"
      [dates]="cancelDates()"
      [busy]="cancelling()"
      (confirmed)="cancel()"
      (dismissed)="toCancel.set(null)"
    />
  `,
})
export class ModuleEnrollment {
  private readonly service = inject(HomeService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly list = viewChild(UpcomingModules);

  /** Códigos de los niveles que la persona busca obtener. */
  readonly levels = input.required<ReadonlySet<string>>();

  /** Ids de los módulos que la persona aprobó y puede presentar hoy. */
  readonly approved = input.required<ReadonlySet<number>>();

  /**
   * Lo que va encima todavía carga: mostrar ya la lista la movería bajo el dedo, y un toque inscribe.
   */
  readonly waiting = input(false);

  protected readonly sessions = refreshableResource({
    stream: () => this.service.getUpcomingSessions(),
  });

  /** Programaciones con una inscripción o cancelación en curso. */
  protected readonly pending = signal<ReadonlySet<number>>(new Set());

  /** Programación cuya cancelación espera confirmación. */
  protected readonly toCancel = signal<HomeSession | null>(null);

  protected readonly cancelDates = computed(() => {
    const session = this.toCancel();
    return session ? sessionDates(session) : [];
  });

  protected readonly cancelling = computed(() => {
    const session = this.toCancel();
    return session !== null && this.pending().has(session.id);
  });

  private readonly pinned = signal<ReadonlyMap<number, HomeSessionGroup>>(new Map());

  protected readonly shown = computed(() =>
    homeSessions(
      this.sessions.hasValue() ? this.sessions.value() : [],
      MAX_OTHER_SESSIONS,
      this.pinned(),
    ),
  );

  protected enroll(session: HomeSession): void {
    if (this.pending().has(session.id)) {
      return;
    }
    this.start(session);

    // Sin `takeUntilDestroyed`: salir de la portada abortaría una inscripción ya pedida.
    this.service.enroll(session.id).subscribe({
      next: ({ session: enrolled }) => {
        this.finish(session.id);
        this.replace(enrolled);
        this.toasts.success(this.confirmation(enrolled));
      },
      error: (error: unknown) => {
        this.finish(session.id);
        this.toasts.error(
          problemDetailMessage(error, 'No se pudo completar la inscripción. Inténtalo de nuevo.'),
        );
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.sessions.reload();
        }
      },
    });
  }

  protected cancel(): void {
    const session = this.toCancel();
    if (!session || this.cancelling()) {
      return;
    }
    this.start(session);

    // Sin `takeUntilDestroyed`, igual que al inscribirse.
    this.service.cancelEnrollment(session.id).subscribe({
      next: (updated) => {
        this.finish(session.id);
        this.toCancel.set(null);
        this.replace(updated);
        this.focusRow(session.id);
        this.toasts.success(`Inscripción cancelada: ${updated.moduleName}.`);
      },
      error: (error: unknown) => {
        this.finish(session.id);
        this.toCancel.set(null);
        this.toasts.error(
          problemDetailMessage(error, 'No se pudo cancelar la inscripción. Inténtalo de nuevo.'),
        );
        if (error instanceof HttpErrorResponse && (error.status === 409 || error.status === 404)) {
          this.focusRow(session.id);
          this.sessions.reload();
        }
      },
    });
  }

  /** Marca la petición en curso y fija el lugar que la fila tiene ahora. */
  private start({ id, isEnrolled }: HomeSession): void {
    this.pending.update((ids) => new Set([...ids, id]));
    this.pinned.update((groups) =>
      groups.has(id) ? groups : new Map([...groups, [id, isEnrolled ? 'enrolled' : 'other']]),
    );
  }

  /** El diálogo devuelve el foco a la acción que lo abrió, que puede desaparecer. */
  private focusRow(sessionId: number): void {
    if (!this.destroyRef.destroyed) {
      afterNextRender(() => this.list()?.focusRow(sessionId), { injector: this.injector });
    }
  }

  private finish(sessionId: number): void {
    this.pending.update((ids) => new Set([...ids].filter((id) => id !== sessionId)));
  }

  private replace(updated: HomeSession): void {
    const wasLoading = this.sessions.isLoading();
    // Si una recarga falló, no hay lista que actualizar y leerla lanzaría el error.
    if (this.sessions.hasValue()) {
      this.sessions.update((sessions) =>
        sessions?.map((session) => (session.id === updated.id ? updated : session)),
      );
    }
    // Escribir el valor cancela una recarga en curso.
    if (wasLoading) {
      this.sessions.reload();
    }
  }

  private confirmation(session: HomeSession): string {
    const dates = sessionDates(session);
    const intro = dates.length > 1 ? `Primera de ${dates.length} sesiones: ` : '';
    return `Inscripción confirmada: ${session.moduleName}. ${intro}${dates[0]}.`;
  }
}
