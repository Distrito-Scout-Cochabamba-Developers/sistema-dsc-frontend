import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';

import { AttendanceAlreadyRecordedError } from './attendance-list.errors';
import type { AttendanceListDto, AttendeeDto } from './attendance-list.models';
import { AttendanceListPage } from './attendance-list-page';

const LIST_URL = '/api/v1/sessions/88/attendance-list';

const leader: AttendeeDto = {
  enrollmentId: 41,
  personId: 12,
  firstName: 'Ana',
  lastName: 'Quispe Mamani',
  ciNumber: '6543210',
  ciExtension: 'CB',
  attendeeType: 'LEADER',
  present: null,
};

const rover: AttendeeDto = {
  enrollmentId: 42,
  personId: 13,
  firstName: 'Luis',
  lastName: 'Choque',
  ciNumber: '7654321',
  ciExtension: null,
  attendeeType: 'ROVER_WITHOUT_ACCOUNT',
  present: null,
};

const pendingList: AttendanceListDto = {
  scheduleId: 88,
  programmingId: 15,
  moduleName: 'Módulo 3 - Programa de jóvenes',
  sessionDate: '2026-12-03',
  cancelled: false,
  isRecorded: false,
  recordedBy: null,
  recordedAt: null,
  canRecord: true,
  recordingBlock: null,
  canCorrect: false,
  attendees: [leader, rover],
};

const recordedList: AttendanceListDto = {
  ...pendingList,
  isRecorded: true,
  canRecord: false,
  recordedBy: { userId: 3, personId: 7, fullName: 'María Rojas' },
  recordedAt: '2026-12-04T14:02:11Z',
  attendees: [
    { ...leader, present: true },
    { ...rover, present: false },
  ],
};

describe('AttendanceListPage', () => {
  let fixture: ComponentFixture<AttendanceListPage>;
  let http: HttpTestingController;
  let toasts: NotificationToastService;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AttendanceListPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(AttendanceListPage);
    fixture.componentRef.setInput('scheduleId', '88');
    http = TestBed.inject(HttpTestingController);
    toasts = TestBed.inject(NotificationToastService);
    root = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  async function load(list: AttendanceListDto): Promise<void> {
    fixture.detectChanges();
    http.expectOne(LIST_URL).flush(list);
    await fixture.whenStable();
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  }

  function checkboxes(): HTMLInputElement[] {
    return Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
  }

  function saveButton(): HTMLButtonElement | null {
    return root.querySelector<HTMLButtonElement>('[data-testid="attendance-list-save"] button');
  }

  async function check(index: number): Promise<void> {
    const box = checkboxes()[index]!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('muestra a todos los inscritos con check y distingue al Rover sin cuenta', async () => {
    await load(pendingList);

    const items = Array.from(root.querySelectorAll('[data-testid="attendance-checklist-item"]'));
    expect(items.map((item) => item.getAttribute('data-attendee-id'))).toEqual(['41', '42']);
    expect(checkboxes()).toHaveLength(2);
    expect(checkboxes().every((box) => !box.checked)).toBe(true);
    const types = Array.from(root.querySelectorAll('[data-testid="attendance-checklist-type"]'));
    expect(types.map((type) => type.getAttribute('data-attendee-type'))).toEqual([
      'LEADER',
      'ROVER_WITHOUT_ACCOUNT',
    ]);
    expect(root.textContent).toContain('Ana Quispe Mamani');
    expect(root.textContent).toContain('6543210 CB');
    expect(saveButton()).not.toBeNull();
  });

  it('marca a todos y guarda la lista completa', async () => {
    await load(pendingList);

    byTestId('attendance-checklist-toggle-all')!.querySelector('button')!.click();
    await fixture.whenStable();
    saveButton()!.click();

    const request = http.expectOne(LIST_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      entries: [
        { enrollmentId: 41, present: true },
        { enrollmentId: 42, present: true },
      ],
    });
    request.flush(recordedList);
    await fixture.whenStable();
  });

  it('envía como ausentes a los inscritos que no se marcaron', async () => {
    await load(pendingList);

    await check(0);
    saveButton()!.click();

    expect(http.expectOne(LIST_URL).request.body).toEqual({
      entries: [
        { enrollmentId: 41, present: true },
        { enrollmentId: 42, present: false },
      ],
    });
  });

  it('al guardar muestra un toast de éxito y deja la lista en solo lectura', async () => {
    await load(pendingList);

    await check(0);
    saveButton()!.click();
    http.expectOne(LIST_URL).flush(recordedList);
    await fixture.whenStable();

    expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['success']);
    expect(checkboxes()).toHaveLength(0);
    expect(saveButton()).toBeNull();
    const statuses = Array.from(root.querySelectorAll('[data-testid="attendance-checklist-status"]'));
    expect(statuses.map((status) => status.getAttribute('data-present'))).toEqual([
      'true',
      'false',
    ]);
  });

  it('mientras se guarda, intentar cambiar la asistencia no altera el conteo ni lo enviado', async () => {
    await load(pendingList);
    await check(0);
    const toggleAll = root.querySelector<HTMLButtonElement>('[data-testid="attendance-checklist-toggle-all"] button')!;
    const count = () => byTestId('attendance-checklist-present-count')!.textContent?.trim();

    saveButton()!.click();
    await fixture.whenStable();
    checkboxes()[1]!.click();
    toggleAll.click();
    await fixture.whenStable();

    expect(checkboxes().map((box) => box.checked)).toEqual([true, false]);
    expect(count()).toBe('1');
    const entries = [
      { enrollmentId: leader.enrollmentId, present: true },
      { enrollmentId: rover.enrollmentId, present: false },
    ];
    const first = http.expectOne(LIST_URL);
    expect(first.request.body).toEqual({ entries });
    first.flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    saveButton()!.click();
    const retry = http.expectOne(LIST_URL);
    expect(retry.request.body).toEqual({ entries });
    retry.flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    checkboxes()[1]!.click();
    await fixture.whenStable();
    expect(count()).toBe('2');
  });

  it('bloquea el botón guardar mientras se envía la lista', async () => {
    await load(pendingList);

    saveButton()!.click();
    await fixture.whenStable();

    expect(saveButton()!.disabled).toBe(true);
    saveButton()!.click();
    http.expectOne(LIST_URL).flush(recordedList);
  });

  it('muestra una lista ya anotada en solo lectura, con quién la anotó', async () => {
    await load(recordedList);

    expect(checkboxes()).toHaveLength(0);
    expect(saveButton()).toBeNull();
    expect(byTestId('attendance-checklist-toggle-all')).toBeNull();
    expect(byTestId('attendance-list-recorded-by')?.textContent).toContain('María Rojas');
  });

  it('si el guardado falla muestra un toast de error y conserva lo marcado', async () => {
    await load(pendingList);

    await check(0);
    saveButton()!.click();
    http
      .expectOne(LIST_URL)
      .flush(
        { title: 'Internal Server Error' },
        { status: 500, statusText: 'Internal Server Error' },
      );
    await fixture.whenStable();

    expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['error']);
    expect(checkboxes().map((box) => box.checked)).toEqual([true, false]);
    expect(saveButton()!.disabled).toBe(false);
  });

  it('si otra persona ya la anotó, avisa y recarga la lista en solo lectura', async () => {
    await load(pendingList);

    saveButton()!.click();
    http
      .expectOne(LIST_URL)
      .flush(
        { type: 'urn:dsc:attendance:already-recorded', title: 'Conflict' },
        { status: 409, statusText: 'Conflict' },
      );
    http.expectOne(LIST_URL).flush(recordedList);
    await fixture.whenStable();

    const alreadyRecordedMessage = new AttendanceAlreadyRecordedError(
      undefined as never,
    ).message;
    expect(toasts.toasts().map((toast) => toast.message)).toEqual([alreadyRecordedMessage]);
    expect(checkboxes()).toHaveLength(0);
  });

  it('no permite anotar una sesión que aún no se puede anotar', async () => {
    await load({ ...pendingList, canRecord: false, recordingBlock: 'NOT_STARTED' });

    expect(byTestId('attendance-list-unavailable')?.getAttribute('data-reason')).toBe('not-started');
    expect(checkboxes()).toHaveLength(0);
    expect(saveButton()).toBeNull();
  });

  it('distingue el plazo cerrado de una sesión que aún no comienza', async () => {
    await load({ ...pendingList, canRecord: false, recordingBlock: 'CLOSED' });

    expect(byTestId('attendance-list-unavailable')?.getAttribute('data-reason')).toBe('closed');
    expect(checkboxes()).toHaveLength(0);
    expect(saveButton()).toBeNull();
  });

  it('si el plazo se cierra antes de guardar, avisa y recarga la lista sin controles', async () => {
    await load(pendingList);

    saveButton()!.click();
    http
      .expectOne(LIST_URL)
      .flush(
        { type: 'urn:dsc:attendance:recording-closed', title: 'Conflict' },
        { status: 409, statusText: 'Conflict' },
      );
    http.expectOne(LIST_URL).flush({ ...pendingList, canRecord: false, recordingBlock: 'CLOSED' });
    await fixture.whenStable();

    expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['error']);
    expect(byTestId('attendance-list-unavailable')?.getAttribute('data-reason')).toBe('closed');
    expect(saveButton()).toBeNull();
  });

  it.each([
    { type: 'session-cancelled', block: 'CANCELLED', reason: 'cancelled' },
    { type: 'session-not-started', block: 'NOT_STARTED', reason: 'not-started' },
  ] as const)(
    'si al guardar la API responde $type, avisa y recarga la lista sin controles',
    async ({ type, block, reason }) => {
      await load(pendingList);

      saveButton()!.click();
      http
        .expectOne(LIST_URL)
        .flush(
          { type: `urn:dsc:attendance:${type}`, title: 'Conflict' },
          { status: 409, statusText: 'Conflict' },
        );
      http.expectOne(LIST_URL).flush({ ...pendingList, canRecord: false, recordingBlock: block });
      await fixture.whenStable();

      expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['error']);
      expect(byTestId('attendance-list-unavailable')?.getAttribute('data-reason')).toBe(reason);
      expect(checkboxes()).toHaveLength(0);
      expect(saveButton()).toBeNull();
    },
  );

  describe('si cambiaron los inscritos con la lista abierta', () => {
    const newcomer: AttendeeDto = { ...leader, enrollmentId: 43, personId: 14, firstName: 'Eva' };

    async function saveWithStaleAttendees(): Promise<void> {
      await load(pendingList);
      await check(1);
      saveButton()!.click();
      http
        .expectOne(LIST_URL)
        .flush(
          { type: 'urn:dsc:attendance:invalid-entries', title: 'Bad Request' },
          { status: 400, statusText: 'Bad Request' },
        );
    }

    it('avisa, recarga conservando lo marcado y permite volver a guardar', async () => {
      await saveWithStaleAttendees();
      http.expectOne(LIST_URL).flush({ ...pendingList, attendees: [newcomer, rover] });
      await fixture.whenStable();

      expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['error']);
      expect(checkboxes().map((box) => box.checked)).toEqual([false, true]);

      saveButton()!.click();
      expect(http.expectOne(LIST_URL).request.body).toEqual({
        entries: [
          { enrollmentId: 43, present: false },
          { enrollmentId: 42, present: true },
        ],
      });
    });

    it('si entretanto otra persona la anotó, muestra la asistencia anotada', async () => {
      await saveWithStaleAttendees();
      http.expectOne(LIST_URL).flush(recordedList);
      await fixture.whenStable();

      const statuses = Array.from(
        root.querySelectorAll('[data-testid="attendance-checklist-status"]'),
      );
      expect(statuses.map((status) => status.getAttribute('data-present'))).toEqual([
        'true',
        'false',
      ]);
    });
  });

  it('marca como no anotable una sesión cancelada', async () => {
    await load({ ...pendingList, cancelled: true, canRecord: false, recordingBlock: 'CANCELLED' });

    expect(byTestId('attendance-list-unavailable')?.getAttribute('data-reason')).toBe('cancelled');
    expect(saveButton()).toBeNull();
  });

  it('sin inscritos muestra el estado vacío y no ofrece guardar', async () => {
    await load({ ...pendingList, attendees: [] });

    expect(root.querySelectorAll('[data-testid="empty-state"]')).toHaveLength(1);
    expect(saveButton()).toBeNull();
  });

  it('muestra el error de carga con un enlace de vuelta a las sesiones', async () => {
    fixture.detectChanges();
    http
      .expectOne(LIST_URL)
      .flush(
        { type: 'urn:dsc:authorization:forbidden', title: 'Forbidden' },
        { status: 403, statusText: 'Forbidden' },
      );
    await fixture.whenStable();

    const card = byTestId('state-card')!;
    expect(card.getAttribute('role')).toBe('alert');
    expect(byTestId('state-card-cta')?.getAttribute('href')).toBe('/formacion/asistencia');
    expect(checkboxes()).toHaveLength(0);
  });

  it('muestra un marcador de carga mientras llega la lista', () => {
    fixture.detectChanges();

    expect(byTestId('skeleton')).not.toBeNull();
    http.expectOne(LIST_URL).flush(pendingList);
  });
});
