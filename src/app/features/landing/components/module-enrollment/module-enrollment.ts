import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';
import {
  OwnEnrollmentService,
  type UnconfirmedEnrollment,
} from '@core/services/own-enrollment.service';
import { type EnrollmentListRead, enrollmentList } from '@core/utils/enrollment-list';
import { unconfirmedMessage, verificationOf } from '@core/utils/enrollment-messages';
import { onSameUrlNavigation } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { OutdatedNotice } from '@shared/components/feedback/outdated-notice/outdated-notice';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { enrollmentRefusal } from '@shared/components/module-card/module-programming';
import { CancelEnrollmentDialog } from '@shared/components/overlays/cancel-enrollment-dialog/cancel-enrollment-dialog';
import { isFocusLost } from '@shared/utils/focus';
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
    OutdatedNotice,
    RouterLink,
    SkeletonComponent,
    UpcomingModules,
  ],
  host: { class: 'block' },
  templateUrl: './module-enrollment.html',
})
export class ModuleEnrollment {
  private readonly service = inject(HomeService);
  private readonly enrollment = inject(OwnEnrollmentService);
  private readonly toasts = inject(NotificationToastService);
  private readonly injector = inject(Injector);
  private readonly modules = viewChild(UpcomingModules);
  private readonly listElement = viewChild<UpcomingModules, ElementRef<HTMLElement>>(
    UpcomingModules,
    { read: ElementRef },
  );
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  private readonly range = viewChild<ElementRef<HTMLElement>>('range');

  /** Códigos de los niveles que la persona busca obtener. */
  readonly levels = input.required<ReadonlySet<string>>();

  /** Ids de los módulos que la persona aprobó y puede presentar hoy. */
  readonly approved = input.required<ReadonlySet<number>>();

  /**
   * Lo que va encima todavía carga: mostrar ya la lista la movería bajo el dedo, y un toque inscribe.
   */
  readonly waiting = input(false);

  protected readonly list = enrollmentList<HomeSession>({
    read: () => this.service.getUpcomingSessions(),
    onRead: (read) => this.onRead(read),
    onWithdraw: () => {
      this.toCancelId.set(null);
      this.recoverFocus();
    },
  });

  /** Programaciones con una inscripción o cancelación en curso. */
  protected readonly pending = this.enrollment.pending;

  /** Id de la programación cuya cancelación espera confirmación. */
  protected readonly toCancelId = signal<number | null>(null);

  protected readonly toCancel = computed(
    () => this.upcoming().find(({ id }) => id === this.toCancelId()) ?? null,
  );

  protected readonly cancelDates = computed(() => {
    const session = this.toCancel();
    return session ? sessionWhen(session) : [];
  });

  protected readonly cancelling = computed(() => {
    const session = this.toCancel();
    return session !== null && this.pending().has(session.id);
  });

  private readonly upcoming = computed(() => this.list.sessions() ?? []);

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

  constructor() {
    this.enrollment
      .outcomes<HomeSession>()
      .pipe(takeUntilDestroyed())
      .subscribe(({ sessionId, result }) => {
        if (this.toCancelId() === sessionId) {
          this.toCancelId.set(null);
          if (result !== 'failed') {
            this.focusRow(sessionId);
          }
        }
      });
    onSameUrlNavigation(() => this.list.refresh());
  }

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
    if (this.list.blocked().has(session.id)) {
      return;
    }

    // Sin `takeUntilDestroyed`: el resultado se comunica aunque se salga de la portada.
    this.enrollment.enroll<HomeSession>(session.id).subscribe((outcome) => {
      if (outcome.result === 'confirmed') {
        this.toasts.success(this.confirmation(outcome.session));
      } else {
        this.toasts.error(unconfirmedMessage(outcome));
      }
    });
  }

  protected cancel(): void {
    const session = this.toCancel();
    if (!session || this.list.blocked().has(session.id)) {
      return;
    }

    this.enrollment.cancel<HomeSession>(session.id).subscribe((outcome) => {
      if (outcome.result === 'confirmed') {
        this.toasts.success(`Inscripción cancelada: ${outcome.session.moduleName}.`);
      } else {
        this.toasts.error(unconfirmedMessage(outcome));
      }
    });
  }

  private onRead({ recovering, verified }: EnrollmentListRead): void {
    verified.forEach((write) => this.communicateVerified(write));
    const toCancelId = this.toCancelId();
    const refusal =
      toCancelId === null || this.pending().has(toCancelId)
        ? null
        : enrollmentRefusal('cancel', this.toCancel());
    if (toCancelId !== null && refusal !== null) {
      this.toCancelId.set(null);
      this.toasts.error(refusal);
      this.recoverFocus(toCancelId);
    } else if (recovering) {
      this.recoverFocus(...verified.map(({ sessionId }) => sessionId));
    }
  }

  private communicateVerified(write: UnconfirmedEnrollment): void {
    const session = this.upcoming().find(({ id }) => id === write.sessionId);
    const verification = verificationOf(write, session, enrollmentRefusal(write.action, session));
    if (verification) {
      this.toasts[verification.kind](verification.message);
    }
  }

  /** El diálogo devuelve el foco a la acción que lo abrió, que puede desaparecer. */
  private focusRow(sessionId: number): void {
    afterNextRender(() => this.modules()?.focusRow(sessionId), { injector: this.injector });
  }

  /** Si la acción enfocada desapareció, lleva el foco a su fila o, si no está a la vista, al título. */
  private recoverFocus(...sessionIds: readonly number[]): void {
    afterNextRender(
      () => {
        if (isFocusLost() && !sessionIds.some((id) => this.modules()?.focusRow(id))) {
          this.heading()?.nativeElement.focus({ preventScroll: true });
        }
      },
      { injector: this.injector },
    );
  }

  private confirmation(session: HomeSession): string {
    const dates = sessionWhen(session);
    const intro = dates.length > 1 ? `Primera de ${dates.length} sesiones: ` : '';
    return `Inscripción confirmada: ${session.moduleName}. ${intro}${dates[0]}.`;
  }
}
