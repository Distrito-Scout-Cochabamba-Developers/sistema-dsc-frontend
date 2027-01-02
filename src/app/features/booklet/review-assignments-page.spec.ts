import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';

import {
  ACCEPTED_REVIEW_ASSIGNMENT,
  PENDING_REVIEW_ASSIGNMENT,
  REJECTED_REVIEW_ASSIGNMENT,
  REPLACED_REVIEW_ASSIGNMENT,
} from './booklet.fixtures';
import type { ReviewAssignmentDto } from './booklet.models';
import { ReviewAssignmentsPage } from './review-assignments-page';

const MY_ASSIGNMENTS_URL = '/api/v1/me/review-assignments';

const SECOND_PENDING: ReviewAssignmentDto = {
  ...PENDING_REVIEW_ASSIGNMENT,
  id: 410,
  booklet: {
    id: 12,
    leader: { personId: 50, fullName: 'Carlos Méndez' },
    levelCode: 'IM III',
    branch: { code: 'ROVERS', name: 'Rovers' },
  },
  assignedAt: '2027-02-21T10:00:00Z',
  pendingSubmissionId: 310,
};

const ACCEPTED_WITHOUT_SUBMISSION: ReviewAssignmentDto = {
  ...ACCEPTED_REVIEW_ASSIGNMENT,
  id: 411,
  booklet: {
    id: 14,
    leader: { personId: 55, fullName: 'Sofía Paredes' },
    levelCode: 'IM I-II',
    branch: { code: 'SCOUTS', name: 'Exploradores' },
  },
  pendingSubmissionId: null,
};

/** jsdom no implementa `showModal()` ni `close()`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype;
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

describe('ReviewAssignmentsPage', () => {
  let fixture: ComponentFixture<ReviewAssignmentsPage>;
  let http: HttpTestingController;
  let root: HTMLElement;
  let queryParams$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeAll(polyfillDialog);

  beforeEach(() => {
    vi.useFakeTimers();
    queryParams$ = new BehaviorSubject(convertToParamMap({}));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParams$.asObservable() },
        },
      ],
    });
    fixture = TestBed.createComponent(ReviewAssignmentsPage);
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

  async function load(assignments: readonly ReviewAssignmentDto[]): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: MY_ASSIGNMENTS_URL }).flush(assignments);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  async function clickButton(element: Element | null): Promise<void> {
    element!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
  }

  function rowsOf(tableTestId: string): HTMLElement[] {
    const container = byTestId(tableTestId);
    return container
      ? Array.from(container.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]'))
      : [];
  }

  function openDialogs(): HTMLDialogElement[] {
    return Array.from(root.querySelectorAll<HTMLDialogElement>('dialog')).filter((d) =>
      d.hasAttribute('open'),
    );
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map((toast) => toast.kind);
  }

  describe('carga y secciones', () => {
    it('muestra la carga y separa asignaciones pendientes de cuadernillos aceptados', async () => {
      await settle();
      expect(byTestId('skeleton')).not.toBeNull();

      http
        .expectOne({ method: 'GET', url: MY_ASSIGNMENTS_URL })
        .flush([
          PENDING_REVIEW_ASSIGNMENT,
          ACCEPTED_REVIEW_ASSIGNMENT,
          REJECTED_REVIEW_ASSIGNMENT,
          REPLACED_REVIEW_ASSIGNMENT,
        ]);
      await settle();

      expect(byTestId('skeleton')).toBeNull();
      expect(rowsOf('pending-assignments-table')).toHaveLength(1);
      expect(rowsOf('pending-assignments-table')[0]!.textContent).toContain('Ana Rojas');
      expect(rowsOf('pending-assignments-table')[0]!.textContent).toContain('Lobatos');
      expect(rowsOf('accepted-assignments-table')).toHaveLength(1);
    });

    it('enlaza a revisar cuando hay envío pendiente y a los envíos del cuadernillo en todos los aceptados', async () => {
      await load([ACCEPTED_REVIEW_ASSIGNMENT, ACCEPTED_WITHOUT_SUBMISSION]);

      const rows = rowsOf('accepted-assignments-table');
      expect(rows).toHaveLength(2);
      expect(byTestId('review-submission-link', rows[0]!)?.getAttribute('href')).toBe(
        '/formacion/revisiones/300',
      );
      expect(byTestId('assignment-submissions-link', rows[0]!)?.getAttribute('href')).toBe(
        '/formacion/cuadernillo/5/envios',
      );
      expect(byTestId('review-submission-link', rows[1]!)).toBeNull();
      expect(byTestId('assignment-submissions-link', rows[1]!)?.getAttribute('href')).toBe(
        '/formacion/cuadernillo/14/envios',
      );
    });

    it('muestra estados vacíos cuando no hay asignaciones', async () => {
      await load([]);

      expect(rowsOf('pending-assignments-table')).toHaveLength(0);
      expect(rowsOf('accepted-assignments-table')).toHaveLength(0);
      expect(
        byTestId('pending-assignments-table')?.querySelector('[data-testid="empty-state"]'),
      ).not.toBeNull();
      expect(
        byTestId('accepted-assignments-table')?.querySelector('[data-testid="empty-state"]'),
      ).not.toBeNull();
    });

    it('permite reintentar cuando falla la carga', async () => {
      await settle();
      http.expectOne(MY_ASSIGNMENTS_URL).flush(null, { status: 500, statusText: 'Error' });
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
      await clickButton(byTestId('assignments-retry'));
      http.expectOne(MY_ASSIGNMENTS_URL).flush([ACCEPTED_REVIEW_ASSIGNMENT]);
      await settle();

      expect(rowsOf('accepted-assignments-table')).toHaveLength(1);
    });

    it('informa si la cuenta no tiene dirigente asociado sin ofrecer reintento', async () => {
      await settle();
      http
        .expectOne(MY_ASSIGNMENTS_URL)
        .flush(
          { type: 'urn:dsc:training-history:leader-not-found' },
          { status: 404, statusText: 'Not Found' },
        );
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
      expect(byTestId('assignments-retry')).toBeNull();
    });
  });

  describe('parámetro ?asignacion=id', () => {
    it('destaca y coloca primero la asignación pendiente indicada por ?asignacion=id', async () => {
      queryParams$.next(convertToParamMap({ asignacion: '410' }));
      await load([PENDING_REVIEW_ASSIGNMENT, SECOND_PENDING]);

      const rows = rowsOf('pending-assignments-table');
      expect(rows).toHaveLength(2);
      expect(
        rows[0]!.querySelector('[data-highlighted="true"]')?.getAttribute('data-assignment-id'),
      ).toBe('410');
      expect(rows[1]!.querySelector('[data-highlighted="true"]')).toBeNull();
      expect(byTestId('highlighted-assignment-notice')).toBeNull();
    });

    it('avisa si ?asignacion=id corresponde a una asignación ya respondida o inexistente', async () => {
      queryParams$.next(convertToParamMap({ asignacion: '402' }));
      await load([REJECTED_REVIEW_ASSIGNMENT]);

      expect(byTestId('highlighted-assignment-notice')).not.toBeNull();

      queryParams$.next(convertToParamMap({ asignacion: '999' }));
      await load([REJECTED_REVIEW_ASSIGNMENT]);

      expect(byTestId('highlighted-assignment-notice')).not.toBeNull();
    });

    it('al cambiar ?asignacion con la pantalla abierta recarga y destaca la asignación nueva', async () => {
      await load([PENDING_REVIEW_ASSIGNMENT]);

      queryParams$.next(convertToParamMap({ asignacion: '410' }));
      await load([PENDING_REVIEW_ASSIGNMENT, SECOND_PENDING]);

      expect(byTestId('highlighted-assignment-notice')).toBeNull();
      expect(
        root.querySelector('[data-highlighted="true"]')?.getAttribute('data-assignment-id'),
      ).toBe('410');
    });
  });

  describe('aceptar y rechazar asignaciones', () => {
    it('confirma y acepta una asignación, muestra toast de éxito y actualiza las listas', async () => {
      await load([PENDING_REVIEW_ASSIGNMENT]);

      await clickButton(byTestId('accept-assignment-action'));
      expect(openDialogs()).toHaveLength(1);

      await clickButton(byTestId('assignment-decision-confirm'));
      const req = http.expectOne({
        method: 'POST',
        url: '/api/v1/review-assignments/400/accept',
      });
      expect(req.request.body).toEqual({});
      req.flush({ ...PENDING_REVIEW_ASSIGNMENT, status: 'ACCEPTED' });
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http
        .expectOne({ method: 'GET', url: MY_ASSIGNMENTS_URL })
        .flush([{ ...PENDING_REVIEW_ASSIGNMENT, status: 'ACCEPTED' }]);
      await settle();

      expect(openDialogs()).toHaveLength(0);
      expect(rowsOf('pending-assignments-table')).toHaveLength(0);
      expect(rowsOf('accepted-assignments-table')).toHaveLength(1);
    });

    it('cancelar la confirmación no envía la petición', async () => {
      await load([PENDING_REVIEW_ASSIGNMENT]);

      await clickButton(byTestId('accept-assignment-action'));
      await clickButton(byTestId('assignment-decision-cancel'));

      expect(openDialogs()).toHaveLength(0);
      http.expectNone({ method: 'POST', url: '/api/v1/review-assignments/400/accept' });
    });

    it('confirma y rechaza una asignación con toast de resultado', async () => {
      await load([PENDING_REVIEW_ASSIGNMENT]);

      await clickButton(byTestId('reject-assignment-action'));
      expect(openDialogs()).toHaveLength(1);

      await clickButton(byTestId('assignment-decision-confirm'));
      const req = http.expectOne({
        method: 'POST',
        url: '/api/v1/review-assignments/400/reject',
      });
      expect(req.request.body).toEqual({});
      req.flush(REJECTED_REVIEW_ASSIGNMENT);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http
        .expectOne({ method: 'GET', url: MY_ASSIGNMENTS_URL })
        .flush([REJECTED_REVIEW_ASSIGNMENT]);
      await settle();

      expect(rowsOf('pending-assignments-table')).toHaveLength(0);
    });

    it('evita el doble envío si se confirma mientras la petición está en curso', async () => {
      await load([PENDING_REVIEW_ASSIGNMENT]);

      await clickButton(byTestId('accept-assignment-action'));
      await clickButton(byTestId('assignment-decision-confirm'));
      await clickButton(byTestId('assignment-decision-confirm'));

      const req = http.expectOne({
        method: 'POST',
        url: '/api/v1/review-assignments/400/accept',
      });
      req.flush({ ...PENDING_REVIEW_ASSIGNMENT, status: 'ACCEPTED' });
      await settle();
      http
        .expectOne({ method: 'GET', url: MY_ASSIGNMENTS_URL })
        .flush([{ ...PENDING_REVIEW_ASSIGNMENT, status: 'ACCEPTED' }]);
      await settle();
    });

    it('un fallo al responder se explica en el diálogo, sin toast, y se limpia al reabrir', async () => {
      await load([PENDING_REVIEW_ASSIGNMENT]);
      await clickButton(byTestId('accept-assignment-action'));
      await clickButton(byTestId('assignment-decision-confirm'));
      http.expectOne({ method: 'POST', url: '/api/v1/review-assignments/400/accept' }).flush({ detail: 'Servicio no disponible.' }, { status: 500, statusText: 'Error' });
      await settle();

      expect(openDialogs()).toHaveLength(1);
      expect(root.querySelector('dialog[open] [role="alert"]')!.textContent).toContain('Servicio no disponible.');
      expect(toastKinds()).toEqual([]);

      await clickButton(byTestId('assignment-decision-cancel'));
      await clickButton(byTestId('accept-assignment-action'));
      expect(openDialogs()).toHaveLength(1);
      expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
    });

    it.each([403, 409])(
      'ante %i al responder muestra toast de error, cierra el diálogo y recarga',
      async (status) => {
        await load([PENDING_REVIEW_ASSIGNMENT]);

        await clickButton(byTestId('accept-assignment-action'));
        await clickButton(byTestId('assignment-decision-confirm'));
        http
          .expectOne({ method: 'POST', url: '/api/v1/review-assignments/400/accept' })
          .flush({ detail: 'Esta asignación ya no está pendiente.' }, { status, statusText: 'Error' });
        await settle();

        expect(toastKinds()).toEqual(['error']);
        http.expectOne({ method: 'GET', url: MY_ASSIGNMENTS_URL }).flush([]);
        await settle();
        expect(openDialogs()).toHaveLength(0);
      },
    );
  });
});
