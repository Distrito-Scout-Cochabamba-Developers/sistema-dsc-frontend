import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import type { SubmissionBlocker } from '@core/models/submission-blocker';
import { AuthSessionService } from '@core/services/auth-session.service';
import { refreshableResource } from '@core/utils/refreshable-resource';
import { ButtonComponent } from '@shared/components/buttons/button/button.component';
import { SkeletonComponent } from '@shared/components/feedback/skeleton/skeleton.component';
import { SubmissionStepper } from '@shared/components/indicators/submission-stepper/submission-stepper';
import { StateCard, type StateCardVariant } from '@shared/components/state-card';

import {
  bookletErrorMessage,
  isBookletForbiddenError,
  isBookletNotFoundError,
} from './booklet.errors';
import { type BookletDto, type NextSubmissionDto, isBookletClosed } from './booklet.models';
import { BranchReportWithdrawal } from './components/branch-report-withdrawal/branch-report-withdrawal';
import { SubmissionForm } from './components/submission-form/submission-form';
import { SubmissionHistory } from './components/submission-history/submission-history';
import { BookletService } from './services/booklet.service';
import { SubmissionService } from './services/submission.service';
import { injectSubmissionDownload } from './submission-download';
import { submissionTitle } from './submission-guide';

/** Error de carga listo para pintar. */
interface LoadFailure {
  readonly title: string;
  readonly message: string;
  readonly variant: StateCardVariant;
  readonly retryable: boolean;
}

/** Quién mira la pantalla; solo el asesor con vínculo aceptado puede enviar. */
type Viewer = 'advisor' | 'leader' | 'reader';

/** Motivo por el que la pantalla no ofrece hacer un envío. */
interface SubmissionNotice {
  readonly id:
    | 'closed'
    | 'awaiting-confirmation'
    | 'advisor-missing'
    | 'advisor-pending'
    | 'under-review'
    | 'not-enabled'
    | 'branch-pending'
    | 'branch-missing'
    | 'waiting-advisor';
  readonly title: string;
  readonly message: string;
  /** Pantalla donde quien mira puede resolverlo. */
  readonly cta?: { readonly label: string; readonly link: string } | undefined;
}

const BRANCH_HISTORY_CTA = { label: 'Actualizar mi rama', link: '/perfil/historial' };
const CHOOSE_ADVISOR_CTA = { label: 'Elegir asesor', link: '/formacion/cuadernillo' };

const NOT_FOUND: LoadFailure = {
  title: 'No encontramos este cuadernillo',
  message: 'Revisa el enlace o vuelve a la lista de cuadernillos.',
  variant: 'info',
  retryable: false,
};

function parsePositiveId(raw: string | undefined): number | null {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function toLoadFailure(error: unknown): LoadFailure {
  if (isBookletNotFoundError(error)) {
    return NOT_FOUND;
  }
  return isBookletForbiddenError(error)
    ? {
        title: 'No puedes ver estos envíos',
        message:
          'Solo los ven el dirigente, su Asesor Personal de Formación, el revisor y quienes supervisan la formación.',
        variant: 'info',
        retryable: false,
      }
    : {
        title: 'No se pudieron cargar los envíos',
        message: bookletErrorMessage(error, 'Revisa tu conexión e inténtalo de nuevo.'),
        variant: 'danger',
        retryable: true,
      };
}

/** Aviso sobre la rama actual, que solo puede cambiar el propio dirigente. */
function branchNotice(
  blocker: SubmissionBlocker,
  { leader }: BookletDto,
  viewer: Viewer,
): SubmissionNotice {
  const cta = viewer === 'leader' ? BRANCH_HISTORY_CTA : undefined;
  switch (blocker) {
    case 'BRANCH_UPDATE_PENDING': {
      const reported = `Se avisó a ${leader.fullName} que su rama actual no es correcta. El envío se habilitará cuando la actualice`;
      const messages: Record<Viewer, string> = {
        leader:
          'Tu Asesor Personal de Formación avisó que tu rama actual no es correcta. Actualízala para que pueda hacer el envío.',
        advisor: `${reported} o si retiras el aviso.`,
        reader: `${reported}.`,
      };
      return {
        id: 'branch-pending',
        title: 'Falta actualizar la rama',
        message: messages[viewer],
        cta,
      };
    }
    case 'BRANCH_MISSING':
      return {
        id: 'branch-missing',
        title: 'Falta registrar la rama',
        message:
          viewer === 'leader'
            ? 'No tienes una rama actual en tu historial. Regístrala para que tu Asesor Personal de Formación pueda hacer el envío.'
            : `${leader.fullName} no tiene una rama actual en su historial. El envío se habilitará cuando la registre.`,
        cta,
      };
  }
}

/** Aviso de un cuadernillo sin vínculo aceptado; solo el dirigente puede elegir asesor. */
function advisorNotice(booklet: BookletDto, viewer: Viewer): SubmissionNotice {
  const { advisory, leader } = booklet;
  if (advisory?.status === 'REQUESTED') {
    return {
      id: 'advisor-pending',
      title: 'Falta que el asesor acepte',
      message: `Los envíos continúan cuando ${advisory.advisor.fullName} acepte la solicitud de asesoría.`,
    };
  }
  const isLeader = viewer === 'leader';
  return {
    id: 'advisor-missing',
    title: 'Falta un Asesor Personal de Formación',
    message: isLeader
      ? 'Tu asesor es quien hace los envíos. Elige uno para continuar con tu cuadernillo.'
      : `Los envíos continúan cuando ${leader.fullName} elija un asesor y este acepte la solicitud.`,
    cta: isLeader ? CHOOSE_ADVISOR_CTA : undefined,
  };
}

function toNotice(booklet: BookletDto, viewer: Viewer): SubmissionNotice | null {
  if (isBookletClosed(booklet.status)) {
    return {
      id: 'closed',
      title: booklet.status === 'NOT_APPROVED' ? 'Cuadernillo no aprobado' : 'Nivel confirmado',
      message: booklet.closure?.reason ? `Motivo del cierre: ${booklet.closure.reason}` : 'No admite más envíos. Puedes consultar los anteriores.',
    };
  }
  if (booklet.status === 'THIRD_SUBMISSION_APPROVED') {
    return {
      id: 'awaiting-confirmation',
      title: 'Tercer envío aprobado',
      message: `Falta que el Responsable de Formación Distrital confirme el nivel ${booklet.levelName}.`,
    };
  }
  if (booklet.status === 'AWAITING_ADVISOR') {
    return advisorNotice(booklet, viewer);
  }
  const reviewing = booklet.submissions.find(({ status }) => status === 'UNDER_REVIEW');
  if (reviewing) {
    return {
      id: 'under-review',
      title: `${submissionTitle(reviewing.number)} en revisión`,
      message: 'El siguiente paso se habilita cuando el revisor termine.',
    };
  }
  const next = booklet.nextSubmission;
  if (!next?.available) {
    return {
      id: 'not-enabled',
      title: 'No hay un envío habilitado',
      message: 'Por ahora no corresponde hacer ningún envío de este cuadernillo.',
    };
  }
  if (booklet.submissionBlocker) {
    return branchNotice(booklet.submissionBlocker, booklet, viewer);
  }
  if (viewer === 'advisor') {
    return null;
  }
  return {
    id: 'waiting-advisor',
    title: `Sigue el ${submissionTitle(next.number).toLowerCase()}`,
    message:
      booklet.advisory?.status === 'ACCEPTED'
        ? `Lo hace ${booklet.advisory.advisor.fullName}, Asesor Personal de Formación.`
        : 'Lo hará el Asesor Personal de Formación cuando haya un vínculo aceptado.',
  };
}

/**
 * Envíos de un cuadernillo (`/formacion/cuadernillo/:id/envios`): el asesor con vínculo aceptado
 * hace el siguiente envío; el dirigente, el revisor y la supervisión consultan las versiones.
 * Admite `?envio={id}` para destacar un envío desde una notificación.
 */
@Component({
  selector: 'app-submissions-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BranchReportWithdrawal,
    ButtonComponent,
    RouterLink,
    SkeletonComponent,
    StateCard,
    SubmissionForm,
    SubmissionHistory,
    SubmissionStepper,
  ],
  templateUrl: './submissions-page.html',
})
export class SubmissionsPage {
  /** Cuadernillo, desde la ruta. */
  readonly id = input<string>();

  protected readonly isBookletClosed = isBookletClosed;

  /** Envío a destacar, desde `?envio=id`. */
  readonly envio = input<string>();

  private readonly booklets = inject(BookletService);
  private readonly service = inject(SubmissionService);
  private readonly session = inject(AuthSessionService);

  private readonly bookletId = computed(() => parsePositiveId(this.id()));
  protected readonly highlightedId = computed(() => parsePositiveId(this.envio()));

  protected readonly resource = refreshableResource({
    params: () => this.bookletId() ?? undefined,
    stream: ({ params: id }) =>
      forkJoin({
        booklet: this.booklets.getBooklet(id),
        submissions: this.service.getSubmissions(id),
      }),
  });

  /** Datos cargados; se conservan durante una recarga. */
  protected readonly data = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  protected readonly failure = computed<LoadFailure | null>(() => {
    if (this.bookletId() === null) {
      return NOT_FOUND;
    }
    const error = this.resource.error();
    return error ? toLoadFailure(error) : null;
  });

  protected readonly viewer = computed<Viewer>(() => {
    const booklet = this.data()?.booklet;
    const personId = this.session.currentUser()?.personId;
    if (!booklet || !personId) {
      return 'reader';
    }
    if (booklet.leader.personId === personId) {
      return 'leader';
    }
    const { advisory } = booklet;
    return advisory?.status === 'ACCEPTED' && advisory.advisor.personId === personId
      ? 'advisor'
      : 'reader';
  });

  protected readonly notice = computed<SubmissionNotice | null>(() => {
    const booklet = this.data()?.booklet;
    return booklet ? toNotice(booklet, this.viewer()) : null;
  });

  /**
   * Envío que el asesor puede hacer; vacío o de un solo elemento, para que `@for` cree un
   * formulario nuevo al cambiar de envío y no arrastre los archivos del anterior.
   */
  protected readonly submittable = computed<readonly NextSubmissionDto[]>(() => {
    const next = this.data()?.booklet.nextSubmission;
    return next && this.viewer() === 'advisor' && this.notice() === null ? [next] : [];
  });

  protected readonly canWithdrawBranchReport = computed(
    () => this.viewer() === 'advisor' && this.notice()?.id === 'branch-pending',
  );

  protected readonly highlightNotFound = computed(() => {
    const id = this.highlightedId();
    const submissions = this.data()?.submissions;
    return (
      id !== null &&
      !this.resource.isLoading() &&
      submissions !== undefined &&
      !submissions.some((submission) => submission.id === id)
    );
  });

  protected readonly download = injectSubmissionDownload(this.bookletId);

  constructor() {
    // Una notificación puede abrir un envío posterior a la última carga con la pantalla ya abierta.
    effect(() => {
      if (this.highlightedId() !== null && untracked(() => this.resource.hasValue())) {
        this.reload();
      }
    });
  }

  protected readonly trackSubmission = (next: NextSubmissionDto): string =>
    `${this.bookletId()}-${next.number}-${next.version}`;

  /** Vuelve a pedir el cuadernillo y sus envíos. */
  protected reload(): void {
    this.resource.reload();
  }
}
