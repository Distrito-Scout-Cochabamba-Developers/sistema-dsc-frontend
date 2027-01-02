import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { NotificationToastService } from '@core/services/notification-toast.service';

import { AdvisoriesPage } from './advisories-page';
import {
  ACCEPTED_ADVISORY,
  CANCELLED_ADVISORY,
  REJECTED_ADVISORY,
  REQUESTED_ADVISORY,
  TERMINATED_ADVISORY,
} from './booklet.fixtures';
import type { AdvisoryDto, MyAdvisoryDto } from './booklet.models';

const MY_ADVISORIES_URL = '/api/v1/me/advisories';

const SECOND_REQUEST: AdvisoryDto = {
  ...REQUESTED_ADVISORY,
  id: 99,
  bookletId: 12,
  leader: { personId: 50, fullName: 'Carlos Méndez' },
  levelCode: 'IM III',
  requestedAt: '2026-12-21T09:00:00Z',
};

const ACTIVE_ADVISORY: AdvisoryDto = {
  ...ACCEPTED_ADVISORY,
  id: 95,
  bookletId: 8,
  leader: { personId: 44, fullName: 'Sofía Paredes' },
  levelCode: 'IM I-II',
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

describe('AdvisoriesPage', () => {
  let fixture: ComponentFixture<AdvisoriesPage>;
  let http: HttpTestingController;
  let root: HTMLElement;
  let queryParams$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeAll(polyfillDialog);

  it('los vínculos cerrados solo permiten consultar el cuadernillo asesorado', async () => {
    const closed = [
      { ...ACTIVE_ADVISORY, bookletStatus: 'NOT_APPROVED' },
      { ...REQUESTED_ADVISORY, bookletStatus: 'LEVEL_CONFIRMED' },
    ] as const;
    await load(closed);
    expect(byTestId('accept-request-action')).toBeNull();
    expect(byTestId('reject-request-action')).toBeNull();
    expect(byTestId('terminate-advisory-action')).toBeNull();
    expect(byTestId('advisory-submissions-link')?.getAttribute('href')).toBe('/formacion/cuadernillo/8/envios');
  });

  it('un exasesor ve el estado del cierre sin enlace al cuadernillo', async () => {
    await load([{ ...TERMINATED_ADVISORY, bookletId: 8, bookletStatus: 'NOT_APPROVED' }]);

    const closed = byTestId('closed-advisory')!;
    expect(byTestId('status-badge', closed)?.getAttribute('data-status')).toBe('NOT_APPROVED');
    expect(byTestId('advisory-submissions-link', closed)).toBeNull();
  });

  it.each([
    ['primero', ['ACCEPTED', 'TERMINATED']],
    ['después', ['TERMINATED', 'ACCEPTED']],
  ] as const)(
    'con un vínculo aceptado y otro terminado del mismo cuadernillo manda el aceptado si llega %s',
    async (_, statuses) => {
      await load(
        statuses.map((status, index) => ({
          ...ACTIVE_ADVISORY,
          id: 200 + index,
          status,
          bookletStatus: 'LEVEL_CONFIRMED' as const,
        })),
      );

      expect(root.querySelectorAll('[data-testid="closed-advisory"]')).toHaveLength(1);
      expect(byTestId('advisory-submissions-link')?.getAttribute('href')).toBe(
        '/formacion/cuadernillo/8/envios',
      );
    },
  );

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
    fixture = TestBed.createComponent(AdvisoriesPage);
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

  async function load(advisories: readonly AdvisoryDto[]): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: MY_ADVISORIES_URL }).flush(advisories);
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
    it('muestra la carga y separa solicitudes pendientes de dirigentes en vías de aprobación', async () => {
      await settle();
      expect(byTestId('skeleton')).not.toBeNull();

      http
        .expectOne({ method: 'GET', url: MY_ADVISORIES_URL })
        .flush([REQUESTED_ADVISORY, ACTIVE_ADVISORY, REJECTED_ADVISORY, TERMINATED_ADVISORY]);
      await settle();

      expect(byTestId('skeleton')).toBeNull();
      expect(rowsOf('pending-requests-table')).toHaveLength(1);
      expect(rowsOf('pending-requests-table')[0]!.textContent).toContain('Ana Rojas');
      expect(rowsOf('active-advisories-table')).toHaveLength(1);
      expect(rowsOf('active-advisories-table')[0]!.textContent).toContain('Sofía Paredes');
    });

    it('enlaza cada dirigente en vías de aprobación con los envíos de su cuadernillo', async () => {
      await load([ACTIVE_ADVISORY]);

      expect(byTestId('advisory-submissions-link')?.getAttribute('href')).toBe(
        '/formacion/cuadernillo/8/envios',
      );
    });

    it('marca y pone primero a los dirigentes que esperan un envío del asesor', async () => {
      const waiting: MyAdvisoryDto = {
        ...ACTIVE_ADVISORY,
        id: 96,
        bookletId: 9,
        nextSubmission: { number: 3, version: 1, available: true },
      };
      await load([
        ACTIVE_ADVISORY,
        { ...ACTIVE_ADVISORY, id: 97, bookletId: 10, nextSubmission: null } as MyAdvisoryDto,
        waiting,
      ]);

      const rows = rowsOf('active-advisories-table');
      expect(
        rows.map((row) => byTestId('advisory-submissions-link', row)?.getAttribute('href')),
      ).toEqual([9, 8, 10].map((id) => `/formacion/cuadernillo/${id}/envios`));
      expect(
        rows.map((row) =>
          byTestId('advisory-next-submission', row)?.getAttribute('data-submission-number'),
        ),
      ).toEqual(['3', undefined, undefined]);
    });

    it('distingue el envío impedido por la rama del dirigente de no tener nada que hacer', async () => {
      const advisories: readonly MyAdvisoryDto[] = [
        { ...ACTIVE_ADVISORY, submissionBlocker: 'BRANCH_MISSING' },
        { ...ACTIVE_ADVISORY, id: 96, bookletId: 9, submissionBlocker: 'BRANCH_UPDATE_PENDING' },
        { ...ACTIVE_ADVISORY, id: 97, bookletId: 10 },
      ];
      await load(advisories);

      const rows = rowsOf('active-advisories-table');
      expect(
        rows.map((row) =>
          byTestId('advisory-submission-blocker', row)?.getAttribute('data-blocker'),
        ),
      ).toEqual(['BRANCH_MISSING', 'BRANCH_UPDATE_PENDING', undefined]);
      expect(rows.map((row) => byTestId('advisory-next-submission', row))).toEqual([
        null,
        null,
        null,
      ]);
    });

    it('muestra estados vacíos cuando no tiene solicitudes ni dirigentes activos', async () => {
      await load([]);

      expect(rowsOf('pending-requests-table')).toHaveLength(0);
      expect(rowsOf('active-advisories-table')).toHaveLength(0);
      expect(byTestId('pending-requests-table')?.querySelector('[data-testid="empty-state"]')).not.toBeNull();
      expect(byTestId('active-advisories-table')?.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    });

    it('permite reintentar cuando falla la carga', async () => {
      await settle();
      http.expectOne(MY_ADVISORIES_URL).flush(null, { status: 500, statusText: 'Error' });
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
      await clickButton(byTestId('advisories-retry'));
      http.expectOne(MY_ADVISORIES_URL).flush([ACTIVE_ADVISORY]);
      await settle();

      expect(rowsOf('active-advisories-table')).toHaveLength(1);
    });

    it('informa si la cuenta no tiene dirigente asociado sin ofrecer reintento', async () => {
      await settle();
      http
        .expectOne(MY_ADVISORIES_URL)
        .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
      await settle();

      expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
      expect(byTestId('advisories-retry')).toBeNull();
    });
  });

  describe('parámetro ?solicitud=id', () => {
    it('destaca y coloca primero la solicitud pendiente indicada por ?solicitud=id', async () => {
      queryParams$.next(convertToParamMap({ solicitud: '99' }));
      await load([REQUESTED_ADVISORY, SECOND_REQUEST]);

      const rows = rowsOf('pending-requests-table');
      expect(rows).toHaveLength(2);
      expect(rows[0]!.querySelector('[data-highlighted="true"]')?.getAttribute('data-advisory-id')).toBe('99');
      expect(rows[1]!.querySelector('[data-highlighted="true"]')).toBeNull();
      expect(byTestId('highlighted-request-notice')).toBeNull();
    });

    it('muestra un aviso si ?solicitud=id corresponde a una solicitud ya respondida o inexistente', async () => {
      queryParams$.next(convertToParamMap({ solicitud: '91' }));
      await load([REJECTED_ADVISORY]);

      expect(byTestId('highlighted-request-notice')).not.toBeNull();

      queryParams$.next(convertToParamMap({ solicitud: '999' }));
      await load([REJECTED_ADVISORY]);
      expect(byTestId('highlighted-request-notice')).not.toBeNull();
    });

    it('al cambiar ?solicitud con la pantalla abierta recarga y encuentra la solicitud nueva', async () => {
      await load([REQUESTED_ADVISORY]);

      queryParams$.next(convertToParamMap({ solicitud: '99' }));
      await load([REQUESTED_ADVISORY, SECOND_REQUEST]);

      expect(byTestId('highlighted-request-notice')).toBeNull();
      expect(
        root.querySelector('[data-highlighted="true"]')?.getAttribute('data-advisory-id'),
      ).toBe('99');
    });
  });

  describe('aceptar y rechazar solicitudes', () => {
    it('confirma y acepta una solicitud, muestra toast de éxito y actualiza las listas', async () => {
      await load([REQUESTED_ADVISORY]);

      await clickButton(byTestId('accept-request-action'));
      expect(openDialogs()).toHaveLength(1);

      await clickButton(byTestId('advisory-decision-confirm'));
      const req = http.expectOne({ method: 'POST', url: '/api/v1/advisories/90/accept' });
      expect(req.request.body).toEqual({});
      req.flush(ACCEPTED_ADVISORY);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MY_ADVISORIES_URL }).flush([ACCEPTED_ADVISORY]);
      await settle();

      expect(openDialogs()).toHaveLength(0);
      expect(rowsOf('pending-requests-table')).toHaveLength(0);
      expect(rowsOf('active-advisories-table')).toHaveLength(1);
    });

    it('cancelar la confirmación no envía la petición', async () => {
      await load([REQUESTED_ADVISORY]);

      await clickButton(byTestId('accept-request-action'));
      await clickButton(byTestId('advisory-decision-cancel'));

      expect(openDialogs()).toHaveLength(0);
      http.expectNone({ method: 'POST', url: '/api/v1/advisories/90/accept' });
    });

    it('confirma y rechaza una solicitud con toast de resultado', async () => {
      await load([REQUESTED_ADVISORY]);

      await clickButton(byTestId('reject-request-action'));
      expect(openDialogs()).toHaveLength(1);

      await clickButton(byTestId('advisory-decision-confirm'));
      const req = http.expectOne({ method: 'POST', url: '/api/v1/advisories/90/reject' });
      expect(req.request.body).toEqual({});
      req.flush(REJECTED_ADVISORY);
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MY_ADVISORIES_URL }).flush([REJECTED_ADVISORY]);
      await settle();

      expect(rowsOf('pending-requests-table')).toHaveLength(0);
    });

    it('un fallo al responder se explica en el diálogo, sin toast, y se limpia al reabrir', async () => {
      await load([REQUESTED_ADVISORY]);
      await clickButton(byTestId('accept-request-action'));
      await clickButton(byTestId('advisory-decision-confirm'));
      http.expectOne({ method: 'POST', url: '/api/v1/advisories/90/accept' }).flush({ detail: 'Servicio no disponible.' }, { status: 500, statusText: 'Error' });
      await settle();

      expect(openDialogs()).toHaveLength(1);
      expect(root.querySelector('dialog[open] [role="alert"]')!.textContent).toContain('Servicio no disponible.');
      expect(toastKinds()).toEqual([]);

      await clickButton(byTestId('advisory-decision-cancel'));
      await clickButton(byTestId('accept-request-action'));
      expect(openDialogs()).toHaveLength(1);
      expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
    });

    it('ante 409 al aceptar muestra toast de error, cierra el diálogo y recarga', async () => {
      await load([REQUESTED_ADVISORY]);

      await clickButton(byTestId('accept-request-action'));
      await clickButton(byTestId('advisory-decision-confirm'));
      http
        .expectOne({ method: 'POST', url: '/api/v1/advisories/90/accept' })
        .flush({ detail: 'Esta solicitud ya fue respondida.' }, { status: 409, statusText: 'Conflict' });
      await settle();

      expect(toastKinds()).toEqual(['error']);
      http.expectOne({ method: 'GET', url: MY_ADVISORIES_URL }).flush([CANCELLED_ADVISORY]);
      await settle();
      expect(openDialogs()).toHaveLength(0);
      expect(rowsOf('pending-requests-table')).toHaveLength(0);
    });
  });

  describe('terminar vínculo desde asesorías', () => {
    it('un fallo al terminar se explica en el diálogo, conserva el motivo y se limpia al reabrir', async () => {
      await load([ACTIVE_ADVISORY]);
      await clickButton(byTestId('terminate-advisory-action'));
      const reason = () => root.querySelector<HTMLTextAreaElement>('dialog[open] textarea')!;
      reason().value = 'Cambio de horario';
      reason().dispatchEvent(new Event('input'));
      await settle();
      await clickButton(byTestId('reason-dialog-confirm'));
      http
        .expectOne({ method: 'POST', url: `/api/v1/advisories/${ACTIVE_ADVISORY.id}/terminate` })
        .flush({ detail: 'Servicio no disponible.' }, { status: 500, statusText: 'Error' });
      await settle();

      expect(root.querySelector('dialog[open] [role="alert"]')!.textContent).toContain('Servicio no disponible.');
      expect(reason().value).toBe('Cambio de horario');
      expect(toastKinds()).toEqual([]);

      await clickButton(byTestId('reason-dialog-cancel'));
      await clickButton(byTestId('terminate-advisory-action'));
      expect(reason().value).toBe('');
      expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
    });

    it('termina un vínculo activo con motivo opcional y avisa con un toast', async () => {
      await load([ACTIVE_ADVISORY]);

      await clickButton(byTestId('terminate-advisory-action'));
      expect(openDialogs()).toHaveLength(1);

      const textarea = root.querySelector<HTMLTextAreaElement>('dialog[open] textarea')!;
      textarea.value = 'No puedo continuar este semestre';
      textarea.dispatchEvent(new Event('input'));
      await settle();

      await clickButton(byTestId('reason-dialog-confirm'));
      const req = http.expectOne({
        method: 'POST',
        url: `/api/v1/advisories/${ACTIVE_ADVISORY.id}/terminate`,
      });
      expect(req.request.body).toEqual({ reason: 'No puedo continuar este semestre' });
      req.flush({ ...TERMINATED_ADVISORY, id: ACTIVE_ADVISORY.id });
      await settle();

      expect(toastKinds()).toEqual(['success']);
      http.expectOne({ method: 'GET', url: MY_ADVISORIES_URL }).flush([]);
      await settle();
      expect(rowsOf('active-advisories-table')).toHaveLength(0);
    });
  });
});
