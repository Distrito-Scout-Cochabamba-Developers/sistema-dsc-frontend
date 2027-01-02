import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import type { AuthRoleCode } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import type { AttendanceListDto } from './attendance-list.models';
import { AttendanceListPage } from './attendance-list-page';

const LIST_URL = '/api/v1/sessions/88/attendance-list';
const CORRECTIONS_URL = `${LIST_URL}/corrections`;

const recordedList: AttendanceListDto = {
  scheduleId: 88,
  programmingId: 15,
  moduleName: 'Módulo 3 - Programa de jóvenes',
  sessionDate: '2026-12-03',
  cancelled: false,
  isRecorded: true,
  recordedBy: { userId: 3, personId: 7, fullName: 'María Rojas' },
  recordedAt: '2026-12-04T14:02:11Z',
  canRecord: false,
  recordingBlock: null,
  canCorrect: true,
  attendees: [
    {
      enrollmentId: 41,
      personId: 12,
      firstName: 'Ana',
      lastName: 'Quispe Mamani',
      ciNumber: '6543210',
      ciExtension: 'CB',
      attendeeType: 'LEADER',
      present: true,
    },
    {
      enrollmentId: 42,
      personId: 13,
      firstName: 'Luis',
      lastName: 'Choque',
      ciNumber: '7654321',
      ciExtension: null,
      attendeeType: 'ROVER_WITHOUT_ACCOUNT',
      present: false,
    },
  ],
};

const correctedList: AttendanceListDto = {
  ...recordedList,
  attendees: recordedList.attendees.map((attendee) => ({ ...attendee, present: true })),
};

/** jsdom no implementa `showModal()` ni `close()`: se emulan con el atributo `open` y el evento `close`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & Record<string, unknown>;
  if (typeof proto.showModal !== 'function') {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
  }
  if (typeof proto.close !== 'function') {
    proto.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
}

describe('AttendanceListPage: modo corrección', () => {
  let fixture: ComponentFixture<AttendanceListPage>;
  let http: HttpTestingController;
  let toasts: NotificationToastService;
  let root: HTMLElement;

  function signIn(roles: AuthRoleCode[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 3,
      personId: 7,
      username: 'mrojas',
      email: 'mrojas@dsc.org',
      roles,
      displayName: 'María Rojas',
    });
  }

  beforeEach(() => {
    polyfillDialog();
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

  afterEach(() => {
    http.verify();
    TestBed.inject(AuthSessionService).clearSession();
  });

  async function load(list: AttendanceListDto, roles: AuthRoleCode[] = ['DISTRICT_SECRETARY']) {
    signIn(roles);
    fixture.detectChanges();
    http.expectOne(LIST_URL).flush(list);
    fixture.detectChanges();
    if (list.isRecorded) {
      http.expectOne(CORRECTIONS_URL).flush([]);
      await fixture.whenStable();
    }
  }

  function button(testId: string): HTMLButtonElement | null {
    return root.querySelector<HTMLButtonElement>(`[data-testid="${testId}"] button`);
  }

  function checkboxes(): HTMLInputElement[] {
    return Array.from(root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
  }

  function statuses(): (string | null)[] {
    return Array.from(root.querySelectorAll('[data-testid="attendance-checklist-status"]')).map(
      (status) => status.getAttribute('data-present'),
    );
  }

  async function toggle(index: number): Promise<void> {
    const box = checkboxes()[index]!;
    box.checked = !box.checked;
    box.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function click(testId: string): Promise<void> {
    button(testId)!.click();
    await fixture.whenStable();
  }

  function dialog(): HTMLDialogElement | null {
    return root.querySelector('dialog');
  }

  async function typeReason(text: string): Promise<void> {
    const field = dialog()!.querySelector('textarea')!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function startCorrectionOfRover(): Promise<void> {
    await load(recordedList);
    await click('attendance-list-correct');
    await toggle(1);
    await click('attendance-list-correction-save');
  }

  it('la Secretaría Distrital ve el botón para corregir una lista anotada', async () => {
    await load(recordedList);

    expect(button('attendance-list-correct')).not.toBeNull();
    expect(checkboxes()).toHaveLength(0);
  });

  it('no ofrece corregir a otros roles aunque la API lo permita', async () => {
    await load(recordedList, ['ADULT_RESOURCES_COORDINATOR']);

    expect(button('attendance-list-correct')).toBeNull();
  });

  it('no ofrece corregir si la API no lo permite', async () => {
    await load({ ...recordedList, canCorrect: false });

    expect(button('attendance-list-correct')).toBeNull();
  });

  it('carga el historial de una lista anotada para Secretaría', async () => {
    await load(recordedList);
    expect(root.querySelector('app-correction-history')).not.toBeNull();
  });

  it.each([
    { name: 'Coordinador', roles: ['ADULT_RESOURCES_COORDINATOR'] as AuthRoleCode[] },
    { name: 'Disertante de la sesión', roles: [] as AuthRoleCode[] },
  ])('carga el historial para $name sin permitir correcciones', async ({ roles }) => {
    await load({ ...recordedList, canCorrect: false }, roles);
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    expect(button('attendance-list-correct')).toBeNull();
  });

  it('confirma solo los cambios y actualiza la lista y el historial', async () => {
    await startCorrectionOfRover();
    await typeReason('  Firmó la planilla  ');
    await click('reason-dialog-confirm');
    const request = http.expectOne(CORRECTIONS_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ entries: [{ enrollmentId: 42, present: true }], reason: 'Firmó la planilla' });
    request.flush(correctedList);
    fixture.detectChanges();
    http.expectOne(CORRECTIONS_URL).flush([]);
    await fixture.whenStable();
    expect(statuses()).toEqual(['true', 'true']);
    expect(toasts.toasts().some((toast) => toast.kind === 'success')).toBe(true);
  });

  it('muestra las dos correcciones al actualizar el historial tras guardar', async () => {
    await startCorrectionOfRover();
    await click('reason-dialog-confirm');
    http.expectOne(CORRECTIONS_URL).flush(correctedList);
    fixture.detectChanges();
    http.expectOne(CORRECTIONS_URL).flush([
      {
        id: 5, enrollmentId: 42, attendeeFullName: 'Luis Choque', attendeeType: 'ROVER_WITHOUT_ACCOUNT',
        previousPresent: false, newPresent: true, reason: null,
        correctedBy: { userId: 3, personId: 7, fullName: 'María Rojas' }, correctedAt: '2026-12-05T13:20:00Z',
      },
      {
        id: 4, enrollmentId: 41, attendeeFullName: 'Ana Quispe Mamani', attendeeType: 'LEADER',
        previousPresent: true, newPresent: false, reason: 'Planilla',
        correctedBy: { userId: 3, personId: 7, fullName: 'María Rojas' }, correctedAt: '2026-12-04T13:20:00Z',
      },
    ]);
    await fixture.whenStable();
    fixture.detectChanges();
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-testid="audit-timeline-item"]'));
    expect(items.map((item) => item.dataset['eventId'])).toEqual(['5', '4']);
    expect(items[0]?.querySelector('[data-testid="audit-timeline-actor"]')?.textContent).toContain('María Rojas');
    expect(items[0]?.querySelector('time')?.getAttribute('datetime')).toBe('2026-12-05T13:20:00.000Z');
    expect(items[1]?.querySelector('[data-testid="audit-timeline-reason"]')?.textContent).toContain('Planilla');
  });

  it('mientras se guarda la corrección, intentar cambiar la asistencia no altera el conteo ni lo enviado', async () => {
    await startCorrectionOfRover();
    await click('reason-dialog-confirm');

    checkboxes()[0]!.click();
    button('attendance-checklist-toggle-all')!.click();
    await fixture.whenStable();

    expect(checkboxes().map((box) => box.checked)).toEqual([true, true]);
    expect(root.querySelector('[data-testid="attendance-checklist-present-count"]')!.textContent?.trim()).toBe('2');
    const first = http.expectOne(CORRECTIONS_URL);
    first.flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    await click('reason-dialog-confirm');
    const retry = http.expectOne(CORRECTIONS_URL);
    expect(retry.request.body.entries).toEqual([{ enrollmentId: 42, present: true }]);
    retry.flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
  });

  it('conserva los cambios ante un error y permite reintentar sin motivo', async () => {
    await startCorrectionOfRover();
    await click('reason-dialog-confirm');
    const request = http.expectOne(CORRECTIONS_URL);
    expect(request.request.body.reason).toBeNull();
    request.flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();
    expect(root.querySelector('dialog[open] [role="alert"]')).not.toBeNull();
    expect(toasts.toasts()).toEqual([]);
    expect(checkboxes()[1]?.checked).toBe(true);
    await click('reason-dialog-confirm');
    http.expectOne(CORRECTIONS_URL).flush(correctedList);
    fixture.detectChanges();
    http.expectOne(CORRECTIONS_URL).flush([]);
    await fixture.whenStable();
  });

  it('tras un fallo conserva el motivo escrito y al reabrir empieza sin motivo ni error', async () => {
    await startCorrectionOfRover();
    const reason = () => root.querySelector<HTMLTextAreaElement>('dialog[open] textarea')!;
    reason().value = 'Llegó tarde';
    reason().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    await click('reason-dialog-confirm');
    http.expectOne(CORRECTIONS_URL).flush({}, { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(reason().value).toBe('Llegó tarde');
    expect(root.querySelector('dialog[open] [role="alert"]')).not.toBeNull();

    await click('reason-dialog-cancel');
    await click('attendance-list-correction-save');
    expect(reason().value).toBe('');
    expect(root.querySelector('dialog[open] [role="alert"]')).toBeNull();
  });

  it('no envía cambios al cancelar y deshabilita el guardado sin modificaciones', async () => {
    await load(recordedList);
    await click('attendance-list-correct');
    expect(button('attendance-list-correction-save')?.disabled).toBe(true);
    await toggle(1);
    await click('attendance-list-correction-cancel');
    expect(statuses()).toEqual(['true', 'false']);
    http.expectNone(CORRECTIONS_URL);
  });
});
