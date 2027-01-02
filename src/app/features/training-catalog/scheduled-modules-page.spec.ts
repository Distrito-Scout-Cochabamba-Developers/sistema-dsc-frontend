import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NotificationToastService } from '@core/services/notification-toast.service';

import { ScheduledModulesPage } from './scheduled-modules-page';
import type { AdminModuleScheduleApiDto, AdminModuleSessionApiDto } from './training-catalog.models';

describe('ScheduledModulesPage', () => {
  const MODULES = [
    { id: 1, name: 'Administración de proyectos', description: null, trainingLines: [] },
    { id: 2, name: 'Amarres y ensambles', description: null, trainingLines: [] },
  ];
  const FACILITIES = [
    { id: 5, name: 'Casa Distrital', capacity: 25, isActive: true, isUsed: true },
  ];
  let http: HttpTestingController;

  const schedule = (
    id: number,
    sessionDate: string,
    changes: Partial<AdminModuleScheduleApiDto> = {},
  ): AdminModuleScheduleApiDto => ({
    id,
    partNumber: 1,
    partTitle: null,
    sessionDate,
    startTime: '08:30:00',
    endTime: '12:30:00',
    facilityId: null,
    facilityName: null,
    customLocation: null,
    modality: 'IN_PERSON',
    status: 'SCHEDULED',
    cancelledAt: null,
    cancelledBy: null,
    cancellationReason: null,
    instructor: {
      type: 'EXTERNAL',
      fullName: 'Dra. Elena Morales',
      phone: '70712345',
      institution: null,
      personId: null,
      userId: null,
      partNumber: 1,
    },
    ...changes,
  });
  const programming = (
    id: number,
    moduleName: string,
    date: string,
    changes: Partial<AdminModuleSessionApiDto> = {},
  ): AdminModuleSessionApiDto => ({
    id,
    trainingModuleId: 1,
    moduleName,
    capacity: 25,
    enrolledCount: 4,
    status: 'SCHEDULED',
    isRegistrationOpen: true,
    startsAt: `${date}T08:30:00-04:00`,
    endsAt: `${date}T12:30:00-04:00`,
    isEditable: true,
    schedules: [schedule(id * 10, date)],
    ...changes,
  });

  const LATER = programming(1, 'Campismo', '2099-12-20');
  const SOONER = programming(2, 'Primeros auxilios', '2099-12-05', {
    schedules: [
      schedule(20, '2099-12-05', {
        facilityId: 5,
        facilityName: 'Casa Distrital',
        customLocation: 'Piso 2B',
      }),
    ],
  });
  const FINISHED = programming(3, 'Liderazgo', '2020-03-01', {
    status: 'FINISHED',
    isEditable: false,
  });
  const CANCELLED = programming(4, 'Comunicación', '2099-12-10', {
    status: 'CANCELLED',
    isEditable: false,
  });

  function flushLoad(sessions: readonly AdminModuleSessionApiDto[]): void {
    http.expectOne('/api/v1/admin/modules').flush(MODULES);
    http.expectOne('/api/v1/admin/facilities?includeInactive=true').flush(FACILITIES);
    http.expectOne('/api/v1/admin/sessions').flush(sessions);
  }

  function setup(sessions: readonly AdminModuleSessionApiDto[]) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ScheduledModulesPage);
    fixture.detectChanges();
    flushLoad(sessions);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const rows = () => [...root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]')];
    const ids = () =>
      rows().map((row) => sessions.find((item) => row.textContent?.includes(item.moduleName))?.id);
    const click = (selector: string) => {
      root.querySelector<HTMLElement>(selector)!.click();
      fixture.detectChanges();
    };
    const type = (selector: string, value: string, event = 'input') => {
      const control = root.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      control.value = value;
      control.dispatchEvent(new Event(event));
      fixture.detectChanges();
    };
    const submit = () => {
      root
        .querySelector('app-training-catalog-session-modal form')!
        .dispatchEvent(new Event('submit', { cancelable: true }));
      fixture.detectChanges();
    };
    return { fixture, root, rows, ids, click, type, submit };
  }

  afterEach(() => http.verify());

  it('muestra primero las vigentes por fecha y filtra las demás por estado', () => {
    const { ids, type } = setup([LATER, FINISHED, SOONER, CANCELLED]);
    expect(ids()).toEqual([SOONER.id, LATER.id]);

    type('[data-filter-key="status"] select', 'finished', 'change');
    expect(ids()).toEqual([FINISHED.id]);
    type('[data-filter-key="status"] select', 'cancelled', 'change');
    expect(ids()).toEqual([CANCELLED.id]);
    type('[data-filter-key="status"] select', '', 'change');
    expect(ids()).toEqual([SOONER.id, LATER.id, CANCELLED.id, FINISHED.id]);
  });

  it('busca por módulo, disertante o lugar', () => {
    const { ids, type } = setup([LATER, SOONER]);
    type('[data-filter-key="search"] input', 'campismo');
    expect(ids()).toEqual([LATER.id]);
    type('[data-filter-key="search"] input', 'casa distrital');
    expect(ids()).toEqual([SOONER.id]);
    type('[data-filter-key="search"] input', 'elena');
    expect(ids()).toHaveLength(2);
  });

  it('no permite editar ni cancelar lo que ya terminó o se canceló', () => {
    const { root, type } = setup([FINISHED, CANCELLED]);
    type('[data-filter-key="status"] select', '', 'change');
    expect(root.querySelector('[data-testid="edit-programming"]')).toBeNull();
    expect(root.querySelector('[data-testid="cancel-programming"]')).toBeNull();
  });

  it('programa eligiendo el módulo en el formulario y recarga la lista', () => {
    const { fixture, root, rows, click, type, submit } = setup([]);
    click('[data-testid="schedule-module"] button');
    submit();
    expect(root.querySelector('#session-module-search')!.getAttribute('aria-invalid')).toBe('true');
    http.match(({ url }) => url.includes('/instructors/candidates')).forEach((r) => r.flush([]));

    type('#session-module-search', 'AMARRES');
    const options = root.querySelectorAll('app-module-picker [role="option"]');
    expect(options).toHaveLength(1);
    click('app-module-picker [role="option"]');
    expect(root.querySelector('[data-testid="chosen-module"]')!.textContent).toContain(
      MODULES[1]!.name,
    );

    root.querySelectorAll<HTMLElement>('[role="radio"]')[1]!.click();
    fixture.detectChanges();
    type('#session-instructor-external-name', 'Dra. Elena');
    type('#session-instructor-external-phone', '70712345');
    const form = root.querySelector('app-training-catalog-session-modal form')!;
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    const created = http.expectOne('/api/v1/admin/modules/2/sessions');
    expect(created.request.method).toBe('POST');
    created.flush({ id: 9 });
    flushLoad([programming(9, 'Amarres y ensambles', '2099-12-05')]);
    fixture.detectChanges();
    expect(rows()).toHaveLength(1);
  });

  it('edita sin volver a pedir el módulo y actualiza la fila', () => {
    const { fixture, root, rows, click, type, submit } = setup([SOONER]);
    click('[data-testid="edit-programming"] button');
    expect(root.querySelector('app-module-picker')).toBeNull();
    type('#session-capacity', '20');
    submit();

    const saved = http.expectOne({ method: 'PUT', url: '/api/v1/admin/sessions/2' });
    expect(saved.request.body).toMatchObject({
      capacity: 20,
      schedules: [{ id: 20, facilityId: 5, customLocation: 'Piso 2B' }],
    });
    saved.flush({ ...SOONER, capacity: 20 });
    fixture.detectChanges();
    expect(rows()[0]!.querySelector('[data-column="enrolled"]')!.textContent).toContain('20');
  });

  it('avisa a quién se le canceló la inscripción por pasar a ser disertante', () => {
    const { click, submit } = setup([SOONER]);
    const messages = () => TestBed.inject(NotificationToastService).toasts();
    click('[data-testid="edit-programming"] button');
    submit();
    http
      .expectOne('/api/v1/admin/sessions/2')
      .flush({ ...SOONER, cancelledEnrollments: ['Daniel Vargas', 'Ana Rojas'] });

    expect(messages()).toHaveLength(2);
    expect(messages()[1]).toMatchObject({ kind: 'info' });
    expect(messages()[1]!.message).toContain('Daniel Vargas');
    expect(messages()[1]!.message).toContain('Ana Rojas');
  });

  it('muestra el rechazo del servidor en el formulario y lo mantiene abierto', () => {
    const { fixture, root, click, submit } = setup([SOONER]);
    click('[data-testid="edit-programming"] button');
    submit();
    const detail = 'No se puede modificar una programación que ya finalizó.';
    http
      .expectOne('/api/v1/admin/sessions/2')
      .flush({ status: 409, detail }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(
      root.querySelector('app-training-catalog-session-modal [role="alert"]')!.textContent,
    ).toContain(detail);
  });

  it('cancela con motivo tras confirmar; un rechazo conserva la programación', () => {
    const { fixture, root, ids, click, type } = setup([SOONER]);
    const confirm = () => {
      const form = root.querySelector('#cancel-session-reason')!.closest('form')!;
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      form.dispatchEvent(new Event('submit', { cancelable: true }));
      return http.expectOne('/api/v1/admin/sessions/2/cancel');
    };
    click('[data-testid="cancel-programming"] button');
    type('#cancel-session-reason', 'Cambio de calendario');

    const detail = 'Ya tiene asistencia anotada.';
    confirm().flush({ status: 409, detail }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();
    expect(
      root.querySelector('app-training-catalog-cancel-session-dialog [role="alert"]')!.textContent,
    ).toContain(detail);
    expect(ids()).toEqual([SOONER.id]);

    const accepted = confirm();
    expect(accepted.request.body).toEqual({ reason: 'Cambio de calendario' });
    accepted.flush({ ...SOONER, status: 'CANCELLED', isEditable: false });
    fixture.detectChanges();
    expect(ids()).toEqual([]);
  });

  it('cancela desde la edición: cierra el formulario y abre una sola confirmación, la de esa programación', () => {
    const { fixture, root, click } = setup([SOONER, LATER]);
    document.body.append(root);
    const openDialogs = () => [...root.querySelectorAll<HTMLDialogElement>('dialog[open]')];
    const opener = root.querySelectorAll<HTMLElement>('[data-testid="edit-programming"] button')[1]!;
    opener.focus();
    opener.click();
    fixture.detectChanges();
    expect(openDialogs()).toHaveLength(1);

    root.querySelector<HTMLElement>('[data-testid="session-form-cancel-programming"] button')!.focus();
    click('[data-testid="session-form-cancel-programming"] button');
    const [confirmation, ...others] = openDialogs();
    expect(others).toEqual([]);
    expect(confirmation!.closest('app-training-catalog-cancel-session-dialog')).not.toBeNull();
    expect(confirmation!.textContent).toContain(LATER.moduleName);
    expect(document.body.style.overflow).toBe('hidden');
    expect(confirmation!.contains(document.activeElement)).toBe(true);

    click('[data-testid="cancel-session-back"] button');
    expect(openDialogs()).toEqual([]);
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);

    opener.click();
    fixture.detectChanges();
    click('[data-testid="session-form-cancel-programming"] button');
    click('[data-testid="cancel-session-confirm"] button');
    http
      .expectOne('/api/v1/admin/sessions/1/cancel')
      .flush({ ...LATER, status: 'CANCELLED', isEditable: false });
    fixture.detectChanges();
    expect(openDialogs()).toEqual([]);
    expect(document.body.style.overflow).toBe('');
  });

  it('cancela una sola sesión, y al editar no la envía y conserva su número de parte', () => {
    const schedules = [
      schedule(801, '2099-12-10', { partNumber: 1 }),
      schedule(802, '2099-12-11', { partNumber: 2 }),
      schedule(803, '2099-12-12', { partNumber: 3 }),
    ];
    const multiple = programming(95, 'Campismo', '2099-12-10', { schedules });
    const { fixture, root, click, submit } = setup([multiple]);
    const cancelButtons = () =>
      root.querySelectorAll<HTMLElement>('[data-testid="cancel-schedule"] button');
    expect(cancelButtons()).toHaveLength(3);

    cancelButtons()[1]!.click();
    fixture.detectChanges();
    click('[data-testid="reason-dialog-confirm"] button');
    http.expectOne('/api/v1/admin/sessions/95/schedules/802/cancel').flush({
      ...multiple,
      schedules: [schedules[0], { ...schedules[1], status: 'CANCELLED' }, schedules[2]],
    });
    fixture.detectChanges();
    expect(root.querySelectorAll('[data-testid="schedule-cancelled"]')).toHaveLength(1);
    expect(cancelButtons()).toHaveLength(2);

    click('[data-testid="edit-programming"] button');
    submit();
    const saved = http.expectOne({ method: 'PUT', url: '/api/v1/admin/sessions/95' });
    expect(
      saved.request.body.schedules.map(({ id, partNumber }: { id: number; partNumber: number }) => [
        id,
        partNumber,
      ]),
    ).toEqual([
      [801, 1],
      [803, 3],
    ]);
    saved.flush(multiple);
  });
});
