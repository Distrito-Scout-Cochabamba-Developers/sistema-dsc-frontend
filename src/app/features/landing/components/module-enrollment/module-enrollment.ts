import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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
import { sessionWhen } from '@shared/utils/session-when';

import type { HomeSession } from '../../home.models';
import { HomeService } from '../../services/home.service';
import { UpcomingModules } from '../upcoming-modules/upcoming-modules';

const PAGE_SIZE = 3;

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
  templateUrl: './module-enrollment.html',
})
export class ModuleEnrollment {
  private readonly service = inject(HomeService);
  private readonly toasts = inject(NotificationToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly list = viewChild(UpcomingModules);
  private readonly listElement = viewChild<UpcomingModules, ElementRef<HTMLElement>>(
    UpcomingModules,
    { read: ElementRef },
  );
  private readonly range = viewChild<ElementRef<HTMLElement>>('range');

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
    return session ? sessionWhen(session) : [];
  });

  protected readonly cancelling = computed(() => {
    const session = this.toCancel();
    return session !== null && this.pending().has(session.id);
  });

  private readonly upcoming = computed(() =>
    this.sessions.hasValue() ? (this.sessions.value() ?? []) : [],
  );

  private readonly requestedPage = signal(0);

  private readonly lastPage = computed(() =>
    Math.max(0, Math.ceil(this.upcoming().length / PAGE_SIZE) - 1),
  );

  /** Una recarga puede traer menos páginas: se muestra la última que exista. */
  private readonly page = computed(() => Math.min(this.requestedPage(), this.lastPage()));

  protected readonly shown = computed(() => {
    const start = this.page() * PAGE_SIZE;
    return this.upcoming().slice(start, start + PAGE_SIZE);
  });

  /** Posición de la página en la lista completa; `null` si todo cabe en una. */
  protected readonly pager = computed(() => {
    if (this.lastPage() === 0) {
      return null;
    }
    const from = this.page() * PAGE_SIZE + 1;
    return {
      from,
      to: from + this.shown().length - 1,
      total: this.upcoming().length,
      isFirst: this.page() === 0,
      isLast: this.page() === this.lastPage(),
    };
  });

  /**
   * Pasa a la página vecina.
   *
   * @param step - `1` para la siguiente y `-1` para la anterior.
   */
  protected turnPage(step: 1 | -1): void {
    const page = Math.min(Math.max(this.page() + step, 0), this.lastPage());
    const top = this.rangeTop();
    const height = this.listElement()?.nativeElement.offsetHeight ?? 0;
    this.requestedPage.set(page);

    afterNextRender(
      () => {
        this.holdPosition(top, height);
        // En los extremos el botón se deshabilita y perdería el foco.
        if (page === (step === 1 ? this.lastPage() : 0)) {
          this.range()?.nativeElement.focus({ preventScroll: true });
        }
      },
      { injector: this.injector },
    );
  }

  private rangeTop(): number {
    return this.range()?.nativeElement.getBoundingClientRect().top ?? 0;
  }

  /**
   * Una página más corta al final del documento obliga al navegador a subir el desplazamiento, y
   * el paginador escaparía del puntero: en ese caso la lista conserva el alto que tenía.
   */
  private holdPosition(top: number, height: number): void {
    const list = this.listElement()?.nativeElement;
    if (!list) {
      return;
    }
    list.style.minHeight = '';
    if (this.rangeTop() > top) {
      list.style.minHeight = `${height}px`;
      // Con el alto de vuelta, el navegador puede haber recuperado ya el desplazamiento.
      window.scrollBy({ top: this.rangeTop() - top, behavior: 'instant' });
    }
  }

  protected enroll(session: HomeSession): void {
    if (this.pending().has(session.id)) {
      return;
    }
    this.start(session.id);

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
    this.start(session.id);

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

  private start(sessionId: number): void {
    this.pending.update((ids) => new Set([...ids, sessionId]));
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
    const dates = sessionWhen(session);
    const intro = dates.length > 1 ? `Primera de ${dates.length} sesiones: ` : '';
    return `Inscripción confirmada: ${session.moduleName}. ${intro}${dates[0]}.`;
  }
}
