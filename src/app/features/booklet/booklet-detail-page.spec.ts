import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import {
  BOOKLET_DETAIL,
  CLOSED_CONFIRMED_BOOKLET_DETAIL,
  CLOSED_NOT_APPROVED_BOOKLET_DETAIL,
  NEW_BOOKLET,
} from './booklet.fixtures';
import type { BookletDetailDto } from './booklet.models';
import { BookletDetailPage } from './booklet-detail-page';
import { reviewAssignmentsToTimelineEvents } from './review-assignment-timeline.utils';

describe('BookletDetailPage', () => {
  let fixture: ComponentFixture<BookletDetailPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function () {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function () {
      this.removeAttribute('open');
    };
  });

  function login(
    role: 'DISTRICT_TRAINING_MANAGER' | 'ADULT_RESOURCES_COORDINATOR' = 'DISTRICT_TRAINING_MANAGER',
  ): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'x',
      email: 'x@example.com',
      roles: [role],
      displayName: 'x',
    });
  }

  function button(id: string): HTMLButtonElement {
    return byTestId(id)!.querySelector('button')!;
  }

  async function reason(value: string): Promise<void> {
    const field = root.querySelector('dialog[open] textarea') as HTMLTextAreaElement;
    field.value = value;
    field.dispatchEvent(new Event('input'));
    await settle();
  }

  it('solo el Responsable puede cerrar con motivo, sin duplicar el envío', async () => {
    login('ADULT_RESOURCES_COORDINATOR');
    await load();
    expect(byTestId('not-approved')).toBeNull();
    expect(byTestId('reassign')).toBeNull();
    login();
    await settle();
    button('not-approved').click();
    await settle();
    await reason('   ');
    expect(button('reason-dialog-confirm').disabled).toBe(true);
    await reason('  Plazo vencido  ');
    button('reason-dialog-confirm').click();
    button('reason-dialog-confirm').click();
    const request = http.expectOne({ method: 'POST', url: '/api/v1/booklets/5/not-approved' });
    expect(request.request.body).toEqual({ reason: 'Plazo vencido' });
    request.flush(CLOSED_NOT_APPROVED_BOOKLET_DETAIL.booklet);
    await load(CLOSED_NOT_APPROVED_BOOKLET_DETAIL);
    expect(TestBed.inject(NotificationToastService).toasts().at(-1)?.kind).toBe('success');
    expect(byTestId('not-approved')).toBeNull();
    expect(byTestId('reassign')).toBeNull();
  });

  const candidate = {
    personId: 35,
    fullName: 'Eva Ríos',
    activeReviews: 13,
    scoutGroup: 'Tunari',
    sameScoutGroup: true,
    ledBranch: true,
  };

  async function openCandidates(items = [candidate]): Promise<void> {
    button('reassign').click();
    await settle();
    http.expectOne({ method: 'GET', url: '/api/v1/booklets/5/reviewer-candidates' }).flush(items);
    await settle();
  }

  it.each([401, null])(
    'reasigna con candidato, motivo y asignación esperada %s',
    async (expectedAssignmentId) => {
      login();
      await load(
        expectedAssignmentId ? BOOKLET_DETAIL : { ...BOOKLET_DETAIL, reviewAssignments: [] },
      );
      await openCandidates();
      const list = byTestId('candidates')!;
      expect(list.textContent).toContain(candidate.scoutGroup);
      expect(list.textContent).toContain(candidate.fullName);
      expect(list.textContent).toContain('13');
      await reason('   ');
      list.querySelector<HTMLInputElement>('input[type=radio]')!.click();
      await settle();
      expect(button('confirm-reassign').disabled).toBe(true);
      await reason('  Redistribución  ');
      button('confirm-reassign').click();
      button('confirm-reassign').click();
      const request = http.expectOne({ method: 'POST', url: '/api/v1/booklets/5/reviewer' });
      expect(request.request.body).toEqual({
        reviewerPersonId: 35,
        expectedAssignmentId,
        reason: 'Redistribución',
      });
      request.flush({ ...BOOKLET_DETAIL.booklet, reviewer: candidate });
      await load();
      expect(TestBed.inject(NotificationToastService).toasts().at(-1)?.kind).toBe('success');
    },
  );

  it('sin candidatos no ofrece confirmar', async () => {
    login();
    await load();
    await openCandidates([]);
    expect(byTestId('no-candidates')).not.toBeNull();
    expect(byTestId('confirm-reassign')).toBeNull();
  });

  it('antes del primer envío y tras aprobar el tercero solo admite cerrar', async () => {
    login();
    await load({ ...BOOKLET_DETAIL, booklet: NEW_BOOKLET, submissions: [] });
    expect(byTestId('reassign')).toBeNull();
    expect(byTestId('not-approved')).not.toBeNull();
    fixture.componentRef.setInput('id', '6');
    await load(
      {
        ...BOOKLET_DETAIL,
        booklet: { ...BOOKLET_DETAIL.booklet, id: 6, status: 'THIRD_SUBMISSION_APPROVED' },
      },
      6,
    );
    expect(byTestId('reassign')).toBeNull();
    expect(byTestId('not-approved')).not.toBeNull();
  });

  it.each([400, 403, 409])('trata el rechazo de la reasignación (%s)', async (status) => {
    login();
    await load();
    await openCandidates();
    await reason('Cambio de carga');
    expect(button('confirm-reassign').disabled).toBe(true);
    byTestId('candidates')!.querySelector<HTMLInputElement>('input')!.click();
    await settle();
    button('confirm-reassign').click();
    const type =
      status === 409
        ? 'urn:dsc:review-assignment:changed'
        : status === 400
          ? 'urn:dsc:review-assignment:reviewer-not-eligible'
          : 'urn:dsc:authorization:forbidden';
    http.expectOne('/api/v1/booklets/5/reviewer').flush({ type }, { status, statusText: 'Error' });
    await settle();
    if (status === 400) {
      expect(root.querySelector('dialog[open] [role=alert]')).not.toBeNull();
      expect(byTestId('confirm-reassign')).toBeNull();
    } else {
      await load();
      expect(root.querySelector('dialog[open]')).toBeNull();
      expect(TestBed.inject(NotificationToastService).toasts().at(-1)?.kind).toBe('error');
    }
  });

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(BookletDetailPage);
    fixture.componentRef.setInput('id', '5');
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  async function load(detail: BookletDetailDto = BOOKLET_DETAIL, id = 5): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: `/api/v1/booklets/${id}/detail` }).flush(detail);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  it('muestra la carga y luego avance, fechas clave, envíos descargables, asesorías, asignaciones de revisor y el espacio para acciones de cabecera', async () => {
    await settle();
    expect(byTestId('skeleton')).not.toBeNull();

    http.expectOne({ method: 'GET', url: '/api/v1/booklets/5/detail' }).flush(BOOKLET_DETAIL);
    await settle();

    expect(byTestId('skeleton')).toBeNull();
    expect(byTestId('detail-back')?.getAttribute('href')).toBe('/formacion/seguimiento');
    expect(byTestId('booklet-detail-actions')).not.toBeNull();
    expect(byTestId('booklet-closure')).toBeNull();

    // Avance de envíos (app-submission-stepper)
    expect(root.querySelectorAll('[data-testid="submission-step"]')).toHaveLength(3);

    // Fechas clave (app-booklet-key-dates)
    expect(byTestId('key-dates')).not.toBeNull();

    // Envíos con versiones y observaciones (app-submission-history)
    const submissions = root.querySelectorAll('[data-testid="submission-card"]');
    expect(submissions).toHaveLength(2);
    expect(root.querySelectorAll('[data-testid="file-observation"]').length).toBeGreaterThan(0);

    // Descarga de archivo
    const saved: string[] = [];
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push(this.download);
    });
    root.querySelector<HTMLButtonElement>('[data-testid="file-download"] button')!.click();
    await settle();
    http
      .expectOne({ method: 'GET', url: '/api/v1/files/503' })
      .flush(new Blob(['pdf'], { type: 'application/pdf' }));
    await settle();
    expect(saved).toEqual(['segundo.pdf']);
    clickSpy.mockRestore();
    createUrl.mockRestore();
    revokeUrl.mockRestore();

    // Vínculos de asesoría con app-audit-timeline
    const advisoriesSection = byTestId('detail-advisories')!;
    expect(advisoriesSection).not.toBeNull();
    expect(
      advisoriesSection.querySelectorAll('[data-testid="audit-timeline-item"]').length,
    ).toBeGreaterThanOrEqual(5);
    expect(advisoriesSection.textContent).toContain('Cambio de disponibilidad');

    // Asignaciones de revisor con app-audit-timeline
    const assignmentsSection = byTestId('detail-review-assignments')!;
    expect(assignmentsSection).not.toBeNull();
    expect(assignmentsSection.querySelectorAll('[data-testid="audit-timeline-item"]')).toHaveLength(
      4,
    );
    expect(assignmentsSection.textContent).toContain('Jorge Salazar');
    expect(assignmentsSection.textContent).toContain('Rita Paz');
    expect(assignmentsSection.textContent).toContain('Revisor sin disponibilidad');
    const automaticEvent = reviewAssignmentsToTimelineEvents(BOOKLET_DETAIL.reviewAssignments)[0]!;
    const automaticItem = assignmentsSection.querySelector(
      `[data-event-id="${automaticEvent.id}"]`,
    )!;
    expect(byTestId('audit-timeline-actor', automaticItem)?.textContent).toBe(automaticEvent.actor);
  });

  it('muestra las reglas de plazos antes del primer envío y el estado vacío en envíos y asignaciones', async () => {
    await load({
      booklet: NEW_BOOKLET,
      submissions: [],
      advisories: [],
      reviewAssignments: [],
    });

    expect(byTestId('deadline-rules')).not.toBeNull();
    expect(byTestId('key-dates')).toBeNull();
    expect(
      byTestId('detail-review-assignments')?.querySelector('[data-testid="empty-state"]'),
    ).not.toBeNull();
  });

  it('muestra el cierre cuando el cuadernillo fue marcado como no aprobado con motivo o con nivel confirmado', async () => {
    await load(CLOSED_NOT_APPROVED_BOOKLET_DETAIL);

    const closure = byTestId('booklet-closure')!;
    expect(closure).not.toBeNull();
    expect(closure.getAttribute('data-closure-status')).toBe('NOT_APPROVED');
    expect(closure.textContent).toContain('Carlos Méndez');
    expect(byTestId('booklet-closure-reason', closure)?.textContent).toContain(
      'Venció el plazo máximo sin concluir la práctica supervisada.',
    );

    fixture.componentRef.setInput('id', '6');
    await load(CLOSED_CONFIRMED_BOOKLET_DETAIL, 6);

    const confirmedClosure = byTestId('booklet-closure')!;
    expect(confirmedClosure).not.toBeNull();
    expect(confirmedClosure.getAttribute('data-closure-status')).toBe('LEVEL_CONFIRMED');
    expect(byTestId('booklet-closure-reason', confirmedClosure)).toBeNull();
  });

  it('lista asignaciones y vínculos en el orden de su historial, con el vigente primero', async () => {
    await load();

    const names = (section: string, item: string): string[] =>
      Array.from(byTestId(section)!.querySelectorAll(`[data-testid="${item}"]`)).map(
        (el) => el.getAttribute('data-status')!,
      );
    expect(names('detail-review-assignments', 'status-badge')).toEqual(['ACCEPTED', 'REPLACED']);
    expect(names('detail-advisories', 'status-badge')).toEqual(['ACCEPTED', 'TERMINATED']);

    // El reemplazo del anterior y la asignación del nuevo ocurren en el mismo instante.
    const events = Array.from(
      byTestId('detail-review-assignments')!.querySelectorAll('[data-event-id]'),
    ).map((el) => el.getAttribute('data-event-id')!.split('-')[0]);
    expect(events).toEqual(['401', '401', '400', '400']);
  });

  it('en un cuadernillo cerrado ningún envío queda como paso actual o pendiente', async () => {
    await load(CLOSED_NOT_APPROVED_BOOKLET_DETAIL);

    const stepper = root.querySelector('app-submission-stepper')!;
    expect(stepper.querySelector('[aria-current="step"]')).toBeNull();
    expect(stepper.querySelector('[data-status="PENDING"]')).toBeNull();
  });

  it('muestra el cotejo de módulos en un tercer envío cuando está presente', async () => {
    await load({
      ...BOOKLET_DETAIL,
      submissions: [
        {
          ...BOOKLET_DETAIL.submissions[0]!,
          id: 350,
          number: 3,
          version: 1,
          moduleCheck: {
            asOf: '2027-06-01',
            levelCode: 'IM I-II',
            requirement: { minMandatory: 2, total: 3 },
            modules: [
              {
                moduleId: 10,
                name: 'Método Scout',
                kind: 'MANDATORY',
                approvalDate: '2026-05-10',
              },
              {
                moduleId: 11,
                name: 'Campismo',
                kind: 'VOLUNTARY',
                approvalDate: '2026-06-15',
              },
            ],
            mandatoryCount: 1,
            totalCount: 2,
            meetsRequirement: false,
          },
        },
      ],
    });

    const moduleCheck = byTestId('submission-module-check');
    expect(moduleCheck).not.toBeNull();
    expect(moduleCheck?.textContent).toContain('Método Scout');
    expect(moduleCheck?.textContent).toContain('Campismo');
  });

  it('trata identificador inválido, 404, 403 y 500 reintentable', async () => {
    fixture.componentRef.setInput('id', 'invalido');
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('detail-retry')).toBeNull();

    fixture.componentRef.setInput('id', '99');
    await settle();
    http
      .expectOne('/api/v1/booklets/99/detail')
      .flush({ type: 'urn:dsc:booklet:not-found' }, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('state-card-cta')?.getAttribute('href')).toBe('/formacion/seguimiento');

    fixture.componentRef.setInput('id', '100');
    await settle();
    http
      .expectOne('/api/v1/booklets/100/detail')
      .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('detail-retry')).toBeNull();

    fixture.componentRef.setInput('id', '5');
    await settle();
    http
      .expectOne('/api/v1/booklets/5/detail')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
    byTestId('detail-retry')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
    http.expectOne('/api/v1/booklets/5/detail').flush(BOOKLET_DETAIL);
    await settle();
    expect(byTestId('key-dates')).not.toBeNull();
  });
});
