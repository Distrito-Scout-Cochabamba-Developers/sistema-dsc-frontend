import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';

import { TrainingCatalogPage } from './training-catalog-page';

describe('TrainingCatalogPage', () => {
  let http: HttpTestingController;

  const sample = {
    id: 1,
    name: 'Módulo de Liderazgo y Servicio',
    description: 'Taller de liderazgo',
    trainingLines: [
      { id: 1, code: 'AE', name: 'Adultos en el Escultismo', description: null },
    ],
  };

  const lines = [{ id: 1, code: 'AE', name: 'Adultos en el Escultismo', description: null }];
  const facilities = [
    {
      id: 5,
      code: 'CASA',
      name: 'Casa Distrital Cochabamba',
      physicalAddress: 'Av. Heroínas',
      capacity: 25,
      facilityTypeCode: 'SEDE',
      facilityTypeName: 'Sede distrital',
    },
    {
      id: 6,
      code: 'PATIO',
      name: 'Campo Escuela',
      physicalAddress: 'Quillacollo',
      capacity: null,
      facilityTypeCode: 'SEDE',
      facilityTypeName: 'Sede distrital',
    },
  ];

  function flushCatalog(
    facilityItems = facilities,
    sessionItems: readonly unknown[] = [],
    moduleItems: readonly unknown[] = [sample],
  ): void {
    http.expectOne('/api/v1/admin/modules').flush(moduleItems);
    http.expectOne('/api/v1/admin/training-lines').flush(lines);
    http.expectOne('/api/v1/admin/facilities').flush(facilityItems);
    http.expectOne('/api/v1/admin/sessions').flush(sessionItems);
  }

  /** Al enfocar el buscador de disertante se piden sugerencias. */
  function flushInstructorSuggestions(): void {
    http
      .match((request) => request.url.includes('/admin/instructors/candidates'))
      .forEach((request) => request.flush([]));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrainingCatalogPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista módulos de la API y no muestra el formulario de asistencia', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Módulos de formación');
    expect(text).toContain('Módulo de Liderazgo y Servicio');
    expect(text).toContain('Programar módulo');
    expect(text).not.toContain('Carnet de Identidad');
  });

  it('conserva la búsqueda cuando el catálogo se recarga tras publicar', () => {
    const knots = { ...sample, id: 2, name: 'Amarres y ensambles', description: null };
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [], [sample, knots]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const rows = () => root.querySelectorAll('[data-testid="data-table-row"]');
    const search = root.querySelector<HTMLInputElement>('input[type="search"]')!;
    search.value = 'amarres';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(rows()).toHaveLength(1);

    rows()[0]!.querySelector('button')!.click();
    fixture.detectChanges();
    const field = (id: string, value: string) => {
      const input = root.querySelector<HTMLInputElement>(id)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    root.querySelectorAll<HTMLButtonElement>('[role="radio"]')[1]!.click();
    fixture.detectChanges();
    field('#session-instructor-external-name', 'Dra. Elena Morales');
    field('#session-instructor-external-phone', '70712345');
    root.querySelector<HTMLInputElement>('#session-date')!
      .closest('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));

    http.expectOne('/api/v1/admin/modules/2/sessions').flush({ id: 99, status: 'SCHEDULED' });
    flushCatalog(facilities, [], [{ ...sample }, { ...knots }]);
    fixture.detectChanges();

    expect(rows()).toHaveLength(1);
    expect(root.querySelector<HTMLInputElement>('input[type="search"]')!.value).toBe('amarres');
  });

  it('muestra el detail de Problem Details si el GET falla', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();

    const modulesReq = http.expectOne('/api/v1/admin/modules');
    const linesReq = http.expectOne('/api/v1/admin/training-lines');
    const facilitiesReq = http.expectOne('/api/v1/admin/facilities');
    const sessionsReq = http.expectOne('/api/v1/admin/sessions');
    linesReq.flush([]);
    facilitiesReq.flush([]);
    sessionsReq.flush([]);
    modulesReq.flush(
      {
        title: 'Error',
        status: 500,
        detail: 'El catálogo de módulos no está disponible.',
      },
      { status: 500, statusText: 'Server Error' },
    );
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('El catálogo de módulos no está disponible.');
  });

  it('abre el modal de edición con el módulo elegido', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const buttons = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ] as HTMLButtonElement[];
    buttons.find((button) => button.getAttribute('aria-label') === 'Editar')?.click();
    fixture.detectChanges();

    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog');
    expect(dialog?.textContent).toContain('Editar módulo');
    const name = dialog?.querySelector('#catalog-name') as HTMLInputElement | null;
    expect(name?.value).toBe('Módulo de Liderazgo y Servicio');
  });

  it('abre el modal de programación, asigna disertante interno y publica fecha y horas', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const buttons = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ] as HTMLButtonElement[];
    buttons.find((button) => button.textContent?.includes('Programar módulo'))?.click();
    fixture.detectChanges();

    const dialogs = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ] as HTMLDialogElement[];
    const sessionDialog = dialogs.find((dialog) =>
      dialog.textContent?.includes('Programar módulo'),
    );
    expect(sessionDialog).toBeTruthy();

    const date = sessionDialog?.querySelector('#session-date') as HTMLInputElement;
    const start = sessionDialog?.querySelector('#session-start') as HTMLInputElement;
    const end = sessionDialog?.querySelector('#session-end') as HTMLInputElement;
    date.value = '2099-12-01';
    date.dispatchEvent(new Event('input'));
    start.value = '08:30';
    start.dispatchEvent(new Event('input'));
    end.value = '12:30';
    end.dispatchEvent(new Event('input'));

    const searchInput = sessionDialog?.querySelector(
      '#session-instructor-internal-search',
    ) as HTMLInputElement;
    searchInput.value = 'Daniel';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const candidatesReq = http.expectOne('/api/v1/admin/instructors/candidates?search=Daniel');
    expect(candidatesReq.request.method).toBe('GET');
    candidatesReq.flush([
      {
        userId: 5,
        personId: 5,
        fullName: 'Daniel Vargas',
        email: 'daniel.vargas@example.test',
        roles: ['ADULT_RESOURCES_COORDINATOR'],
      },
    ]);
    fixture.detectChanges();

    const option = sessionDialog?.querySelector('[role="option"]') as HTMLButtonElement;
    option.click();
    fixture.detectChanges();

    const publish = [...(sessionDialog?.querySelectorAll('button') ?? [])].find((button) =>
      button.textContent?.includes('Publicar en el calendario'),
    );
    publish?.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/admin/modules/1/sessions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.statusCode).toBeUndefined();
    expect(req.request.body.schedules[0]).toEqual({
      sessionDate: '2099-12-01',
      startTime: '08:30:00',
      endTime: '12:30:00',
      partNumber: 1,
      modality: 'IN_PERSON',
      instructor: {
        type: 'INTERNAL',
        userId: 5,
        personId: 5,
      },
    });
    req.flush({ id: 99, status: 'SCHEDULED' });
    flushCatalog();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Programación de «Módulo de Liderazgo y Servicio» publicada',
    );
  });

  it('publica programación con disertante externo sin cuenta e institución opcional', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const openBtn = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ].find((button) => button.textContent?.includes('Programar módulo')) as HTMLButtonElement;
    openBtn.click();
    fixture.detectChanges();

    const sessionDialog = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ].find((dialog) => dialog.textContent?.includes('Programar módulo'))!;

    const date = sessionDialog.querySelector('#session-date') as HTMLInputElement;
    date.value = '2099-12-01';
    date.dispatchEvent(new Event('input'));

    const externalRadio = [...sessionDialog.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (btn) => btn.textContent?.includes('Externo'),
    )!;
    externalRadio.click();
    fixture.detectChanges();

    const nameInput = sessionDialog.querySelector('#session-instructor-external-name') as HTMLInputElement;
    const phoneInput = sessionDialog.querySelector('#session-instructor-external-phone') as HTMLInputElement;
    nameInput.value = 'Dra. Elena Morales';
    nameInput.dispatchEvent(new Event('input'));
    phoneInput.value = '70712345';
    phoneInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const publish = [...sessionDialog.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Publicar en el calendario'),
    )!;
    publish.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/admin/modules/1/sessions');
    expect(req.request.body.schedules[0].instructor).toEqual({
      type: 'EXTERNAL',
      externalName: 'Dra. Elena Morales',
      externalPhone: '70712345',
      externalInstitution: null,
    });
    req.flush({ id: 100, status: 'SCHEDULED' });
    flushCatalog();
    fixture.detectChanges();
  });

  it('rechaza en cliente programación sin disertante interno seleccionado o con campos externos incompletos', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const openBtn = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ].find((button) => button.textContent?.includes('Programar módulo')) as HTMLButtonElement;
    openBtn.click();
    fixture.detectChanges();

    const sessionDialog = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ].find((dialog) => dialog.textContent?.includes('Programar módulo'))!;

    const date = sessionDialog.querySelector('#session-date') as HTMLInputElement;
    date.value = '2099-12-01';
    date.dispatchEvent(new Event('input'));

    const publish = [...sessionDialog.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Publicar en el calendario'),
    )!;

    publish.click();
    fixture.detectChanges();
    expect(sessionDialog.querySelector('#session-instructor-internal-search')?.getAttribute('aria-invalid')).toBe('true');
    flushInstructorSuggestions();
    http.expectNone('/api/v1/admin/modules/1/sessions');

    const externalRadio = [...sessionDialog.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (btn) => btn.textContent?.includes('Externo'),
    )!;
    externalRadio.click();
    fixture.detectChanges();

    const nameInput = sessionDialog.querySelector('#session-instructor-external-name') as HTMLInputElement;
    nameInput.value = 'Dra. Elena Morales';
    nameInput.dispatchEvent(new Event('input'));
    publish.click();
    fixture.detectChanges();

    expect(sessionDialog.querySelector('#session-instructor-external-phone')?.getAttribute('aria-invalid')).toBe('true');
    http.expectNone('/api/v1/admin/modules/1/sessions');
  });

  it('rechaza en cliente fechas pasadas, horas inválidas y bloques adicionales incompletos', () => {
    vi.useFakeTimers();
    try {
      // 2026-12-01 10:00:00 -04:00 (14:00:00Z)
      vi.setSystemTime(new Date('2026-12-01T14:00:00.000Z'));

      const fixture = TestBed.createComponent(TrainingCatalogPage);
      fixture.detectChanges();
      flushCatalog();
      fixture.detectChanges();

      const openBtn = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
      ].find((button) => button.textContent?.includes('Programar módulo')) as HTMLButtonElement;
      openBtn.click();
      fixture.detectChanges();

      const sessionDialog = [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
      ].find((dialog) => dialog.textContent?.includes('Programar módulo'))!;

      const date = sessionDialog.querySelector('#session-date') as HTMLInputElement;
      const start = sessionDialog.querySelector('#session-start') as HTMLInputElement;
      const end = sessionDialog.querySelector('#session-end') as HTMLInputElement;
      const publish = [...sessionDialog.querySelectorAll('button')].find((button) =>
        button.textContent?.includes('Publicar en el calendario'),
      )!;

      // 1. Fecha pasada en Cochabamba
      date.value = '2026-11-30';
      date.dispatchEvent(new Event('input'));
      start.value = '08:30';
      start.dispatchEvent(new Event('input'));
      end.value = '12:30';
      end.dispatchEvent(new Event('input'));
      publish.click();
      fixture.detectChanges();
      expect(sessionDialog.querySelector('#session-date')?.getAttribute('aria-invalid')).toBe('true');
      http.expectNone('/api/v1/admin/modules/1/sessions');

      // 2. Hoy con hora de inicio ya transcurrida en -04:00
      date.value = '2026-12-01';
      date.dispatchEvent(new Event('input'));
      start.value = '09:30';
      start.dispatchEvent(new Event('input'));
      end.value = '12:30';
      end.dispatchEvent(new Event('input'));
      publish.click();
      fixture.detectChanges();
      expect(sessionDialog.querySelector('#session-start')?.getAttribute('aria-invalid')).toBe('true');
      http.expectNone('/api/v1/admin/modules/1/sessions');

      // 3. Bloque adicional incompleto
      start.value = '11:00';
      start.dispatchEvent(new Event('input'));
      const addBlockBtn = sessionDialog.querySelector<HTMLButtonElement>(
        '[data-testid="add-session-block"] button',
      )!;
      addBlockBtn.click();
      fixture.detectChanges();

      const extraDate = sessionDialog.querySelector('#extra-block-0-date') as HTMLInputElement;
      expect(extraDate).not.toBeNull();
      extraDate.value = '';
      extraDate.dispatchEvent(new Event('input'));
      publish.click();
      fixture.detectChanges();
      expect(sessionDialog.querySelector('#extra-block-0-date')?.getAttribute('aria-invalid')).toBe('true');
      flushInstructorSuggestions();
      http.expectNone('/api/v1/admin/modules/1/sessions');

    } finally {
      vi.useRealTimers();
    }
  });

  it('advierte los niveles que dejan de alcanzar su mínimo al editar las líneas', async () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const levels = () =>
      Array.from(
        root.querySelectorAll<HTMLElement>('[data-testid="unreachable-level"]'),
        ({ dataset }) => dataset['levelCode'],
      );
    const saveEdit = async (unreachableLevels: readonly unknown[]) => {
      root.querySelector<HTMLElement>('[data-testid="edit-module"] button')!.click();
      fixture.detectChanges();
      root
        .querySelector<HTMLFormElement>('[data-testid="module-form"]')!
        .dispatchEvent(new Event('submit'));
      const request = await vi.waitFor(() => http.expectOne('/api/v1/admin/modules/1'));
      request.flush({ ...sample, unreachableLevels });
      flushCatalog();
      fixture.detectChanges();
    };

    await saveEdit([
      {
        code: 'IM-I-II',
        name: 'Insignia de Madera I-II',
        trainingLineCode: 'PJ',
        minMandatoryModulesCount: 2,
        eligibleInLineCount: 1,
      },
    ]);
    expect(levels()).toEqual(['IM-I-II']);

    await saveEdit([]);
    expect(levels()).toEqual([]);
  });

  it('elimina un módulo tras confirmar', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const buttons = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ] as HTMLButtonElement[];
    buttons.find((button) => button.getAttribute('aria-label') === 'Eliminar')?.click();
    fixture.detectChanges();

    const dialogs = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ] as HTMLDialogElement[];
    const confirm = dialogs.find((dialog) => dialog.textContent?.includes('Eliminar módulo'));
    expect(confirm?.textContent).toContain('Módulo de Liderazgo y Servicio');
    const confirmBtn = [...(confirm?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent?.trim() === 'Eliminar',
    );
    confirmBtn?.click();
    fixture.detectChanges();

    http
      .expectOne({
        method: 'DELETE',
        url: '/api/v1/admin/modules/1',
      })
      .flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne('/api/v1/admin/modules').flush([]);
    http.expectOne('/api/v1/admin/training-lines').flush([]);
    http.expectOne('/api/v1/admin/facilities').flush([]);
    http.expectOne('/api/v1/admin/sessions').flush([]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Todavía no hay módulos en la base de datos.',
    );
  });

  it('permite a ADULT_RESOURCES_COORDINATOR programar módulos ocultando acciones de catálogo', () => {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 7,
      personId: 7,
      username: 'daniel.vargas',
      email: 'daniel.vargas@example.test',
      roles: ['ADULT_RESOURCES_COORDINATOR'],
      displayName: 'Daniel Vargas',
    });

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Programar módulo');
    expect(root.textContent).not.toContain('Nuevo módulo');
    expect(root.querySelector('button[aria-label="Editar"]')).toBeNull();
    expect(root.querySelector('button[aria-label="Eliminar"]')).toBeNull();
  });

  it('permite elegir sede, ubicación libre y cupo finito al programar módulo', () => {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 7,
      personId: 7,
      username: 'daniel.vargas',
      email: 'daniel.vargas@example.test',
      roles: ['ADULT_RESOURCES_COORDINATOR'],
      displayName: 'Daniel Vargas',
    });

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const openBtn = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ].find((button) => button.textContent?.includes('Programar módulo')) as HTMLButtonElement;
    openBtn.click();
    fixture.detectChanges();

    const sessionDialog = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ].find((dialog) => dialog.textContent?.includes('Programar módulo'))!;

    const facilitySelect = sessionDialog.querySelector('#session-facility') as HTMLSelectElement;
    expect(facilitySelect).not.toBeNull();
    facilitySelect.value = '5';
    facilitySelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const capacityInput = sessionDialog.querySelector('#session-capacity') as HTMLInputElement;
    expect(capacityInput.disabled).toBe(false);
    expect(capacityInput.value).toBe('25');

    capacityInput.value = '30';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const customLoc = sessionDialog.querySelector('#session-custom-location') as HTMLInputElement;
    customLoc.value = 'Salón 2';
    customLoc.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const externalRadio = [...sessionDialog.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (btn) => btn.textContent?.includes('Externo'),
    )!;
    externalRadio.click();
    fixture.detectChanges();
    const extName = sessionDialog.querySelector('#session-instructor-external-name') as HTMLInputElement;
    const extPhone = sessionDialog.querySelector('#session-instructor-external-phone') as HTMLInputElement;
    extName.value = 'Ing. Marco Paz';
    extName.dispatchEvent(new Event('input'));
    extPhone.value = '70799887';
    extPhone.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const publish = [...sessionDialog.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Publicar en el calendario'),
    )!;
    publish.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/admin/modules/1/sessions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.capacity).toBe(30);
    expect(req.request.body.schedules[0]).toEqual({
      sessionDate: expect.any(String),
      startTime: '08:30:00',
      endTime: '12:30:00',
      partNumber: 1,
      modality: 'IN_PERSON',
      facilityId: 5,
      customLocation: 'Salón 2',
      instructor: {
        type: 'EXTERNAL',
        externalName: 'Ing. Marco Paz',
        externalPhone: '70799887',
        externalInstitution: null,
      },
    });
    req.flush({ id: 101, status: 'SCHEDULED' });
    flushCatalog();
    fixture.detectChanges();
  });

  it('valida cupo negativo y tope de sede en cliente para Secretaría, y muestra error HTTP 403 si el servidor rechaza', () => {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 8,
      personId: 8,
      username: 'secretaria.test',
      email: 'sec@example.test',
      roles: ['DISTRICT_SECRETARY'],
      displayName: 'Secretaría',
    });

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const openBtn = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ].find((button) => button.textContent?.includes('Programar módulo')) as HTMLButtonElement;
    openBtn.click();
    fixture.detectChanges();

    const sessionDialog = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ].find((dialog) => dialog.textContent?.includes('Programar módulo'))!;

    const externalRadio = [...sessionDialog.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (btn) => btn.textContent?.includes('Externo'),
    )!;
    externalRadio.click();
    fixture.detectChanges();
    const extName = sessionDialog.querySelector('#session-instructor-external-name') as HTMLInputElement;
    const extPhone = sessionDialog.querySelector('#session-instructor-external-phone') as HTMLInputElement;
    extName.value = 'Ing. Marco Paz';
    extName.dispatchEvent(new Event('input'));
    extPhone.value = '70799887';
    extPhone.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const facilitySelect = sessionDialog.querySelector('#session-facility') as HTMLSelectElement;
    facilitySelect.value = '5';
    facilitySelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const capacityInput = sessionDialog.querySelector('#session-capacity') as HTMLInputElement;
    capacityInput.value = '-4';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const publish = [...sessionDialog.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Publicar en el calendario'),
    )!;
    publish.click();
    fixture.detectChanges();

    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('entero');
    http.expectNone('/api/v1/admin/modules/1/sessions');

    // Cupo superior al de la sede (25) se bloquea en cliente sin enviar POST 403
    capacityInput.value = '40';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    publish.click();
    fixture.detectChanges();

    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('25 plazas');
    http.expectNone('/api/v1/admin/modules/1/sessions');

    // Cupo dentro del tope (20) sí se envía; si el servidor responde 403 se muestra el detalle
    capacityInput.value = '20';
    capacityInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    publish.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/admin/modules/1/sessions');
    req.flush(
      {
        title: 'Acceso denegado',
        status: 403,
        detail: 'Solo ADMIN o CAE pueden ampliar el cupo o establecerlo sin límite cuando la sede tiene tope.',
      },
      { status: 403, statusText: 'Forbidden' },
    );
    fixture.detectChanges();

    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('ampliar el cupo');
  });

  it('permite programar sin sede con enlace virtual (>200 rechazado) y "Sin cupo límite"', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog();
    fixture.detectChanges();

    const openBtn = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('button'),
    ].find((button) => button.textContent?.includes('Programar módulo')) as HTMLButtonElement;
    openBtn.click();
    fixture.detectChanges();

    const sessionDialog = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('dialog'),
    ].find((dialog) => dialog.textContent?.includes('Programar módulo'))!;

    const externalRadio = [...sessionDialog.querySelectorAll<HTMLButtonElement>('[role="radio"]')].find(
      (btn) => btn.textContent?.includes('Externo'),
    )!;
    externalRadio.click();
    fixture.detectChanges();
    const extName = sessionDialog.querySelector('#session-instructor-external-name') as HTMLInputElement;
    const extPhone = sessionDialog.querySelector('#session-instructor-external-phone') as HTMLInputElement;
    extName.value = 'Ing. Marco Paz';
    extName.dispatchEvent(new Event('input'));
    extPhone.value = '70799887';
    extPhone.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const customLoc = sessionDialog.querySelector('#session-custom-location') as HTMLInputElement;
    customLoc.value = 'x'.repeat(201);
    customLoc.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const publish = [...sessionDialog.querySelectorAll('button')].find((button) =>
      button.textContent?.includes('Publicar en el calendario'),
    )!;
    publish.click();
    fixture.detectChanges();

    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('200');
    http.expectNone('/api/v1/admin/modules/1/sessions');

    customLoc.value = 'https://meet.google.com/scout-cbba';
    customLoc.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    publish.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/admin/modules/1/sessions');
    expect(req.request.body.capacity).toBeNull();
    expect(req.request.body.schedules[0].facilityId).toBeUndefined();
    expect(req.request.body.schedules[0].customLocation).toBe('https://meet.google.com/scout-cbba');
    req.flush({ id: 102, status: 'SCHEDULED' });
    flushCatalog();
    fixture.detectChanges();
  });

  it('lista programaciones con lugar, cupo/inscritos y disertante (InstructorBadge) y permite editar antes de finalizar', () => {
    const editableSession = {
      id: 77,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: 25,
      enrolledCount: 4,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 501,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital Cochabamba',
          customLocation: 'Salón 1',
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'INTERNAL',
            fullName: 'Daniel Vargas',
            phone: null,
            institution: null,
            personId: 5,
            userId: 5,
            partNumber: 1,
          },
        },
      ],
    };

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [editableSession]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Programaciones');
    expect(root.textContent).toContain('Casa Distrital Cochabamba');
    expect(root.textContent).toContain('Salón 1');
    expect(root.textContent).toContain('4 / 25 inscritos');
    expect(root.textContent).toContain('Daniel Vargas');
    expect(root.querySelector('app-instructor-badge')?.textContent).toContain('Interno');

    const editSessionBtn = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Editar programación'),
    ) as HTMLButtonElement;
    expect(editSessionBtn).toBeTruthy();
    expect(editSessionBtn.disabled).toBe(false);
    editSessionBtn.click();
    fixture.detectChanges();

    const sessionDialog = [...root.querySelectorAll('dialog')].find((d) =>
      d.textContent?.includes('Editar programación'),
    )!;
    expect(sessionDialog).toBeTruthy();
    expect((sessionDialog.querySelector('#session-date') as HTMLInputElement).value).toBe('2099-12-05');
    expect((sessionDialog.querySelector('#session-capacity') as HTMLInputElement).value).toBe('25');

    // Modifica ubicación y cupo y guarda
    const customLoc = sessionDialog.querySelector('#session-custom-location') as HTMLInputElement;
    customLoc.value = 'Salón Renovado';
    customLoc.dispatchEvent(new Event('input'));
    const capInput = sessionDialog.querySelector('#session-capacity') as HTMLInputElement;
    capInput.value = '30';
    capInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const saveBtn = [...sessionDialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Guardar cambios'),
    )!;
    saveBtn.click();
    fixture.detectChanges();

    const putReq = http.expectOne('/api/v1/admin/sessions/77');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.capacity).toBe(30);
    expect(putReq.request.body.schedules[0].id).toBe(501);
    expect(putReq.request.body.schedules[0].customLocation).toBe('Salón Renovado');

    const updatedSession = {
      ...editableSession,
      capacity: 30,
      schedules: [{ ...editableSession.schedules[0], customLocation: 'Salón Renovado' }],
    };
    putReq.flush(updatedSession);
    fixture.detectChanges();

    expect(root.textContent).toContain('Salón Renovado');
    expect(root.textContent).toContain('4 / 30 inscritos');
  });

  it('muestra error HTTP ProblemDetails si falla el guardado en edición', () => {
    const editableSession = {
      id: 78,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: 10,
      enrolledCount: 5,
      status: 'OPEN',
      isRegistrationOpen: true,
      startsAt: '2099-12-05T08:30:00-04:00',
      endsAt: '2099-12-05T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 502,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-05',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: null,
          facilityName: null,
          customLocation: 'Virtual',
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: {
            type: 'EXTERNAL',
            fullName: 'Dra. Elena',
            phone: '70712345',
            institution: 'ASB',
            personId: null,
            userId: null,
            partNumber: 1,
          },
        },
      ],
    };

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [editableSession]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const editBtn = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Editar programación'),
    ) as HTMLButtonElement;
    editBtn.click();
    fixture.detectChanges();

    const sessionDialog = [...root.querySelectorAll('dialog')].find((d) =>
      d.textContent?.includes('Editar programación'),
    )!;
    const saveBtn = [...sessionDialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Guardar cambios'),
    )!;
    saveBtn.click();
    fixture.detectChanges();

    const putReq = http.expectOne('/api/v1/admin/sessions/78');
    putReq.flush(
      {
        title: 'Conflicto en la Operación',
        status: 409,
        detail: 'No se puede modificar una programación que ya finalizó.',
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('ya finalizó');
  });

  it('bloquea visualmente la edición cuando la programación finalizó, está cerrada o cancelada', () => {
    const finishedSession = {
      id: 80,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: null,
      enrolledCount: 8,
      status: 'FINISHED',
      isRegistrationOpen: false,
      startsAt: '2026-10-01T08:30:00-04:00',
      endsAt: '2026-10-01T12:30:00-04:00',
      isEditable: false,
      schedules: [
        {
          id: 601,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2026-10-01',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: null,
          facilityName: null,
          customLocation: 'Salón Histórico',
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: null,
        },
      ],
    };
    const cancelledSession = {
      ...finishedSession,
      id: 81,
      status: 'CANCELLED',
      startsAt: '2099-12-20T08:30:00-04:00',
      endsAt: '2099-12-20T12:30:00-04:00',
      isEditable: false,
    };

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [finishedSession, cancelledSession]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Finalizado');
    expect(root.textContent).toContain('Cancelado');
    expect(root.textContent).toContain('Sin cupo límite');
    expect(root.textContent?.toLowerCase()).toContain('inmutabilidad');

    const editBtns = [...root.querySelectorAll('button')].filter((b) =>
      b.textContent?.includes('Editar programación') || b.textContent?.includes('Edición bloqueada'),
    ) as HTMLButtonElement[];
    expect(editBtns.length).toBeGreaterThanOrEqual(2);
    expect(editBtns.every((b) => b.disabled)).toBe(true);
  });

  it('cancela una programación activa tras confirmación explícita con motivo opcional, actualiza estado a Cancelado y bloquea ediciones', () => {
    const activeSession = {
      id: 90,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: 20,
      enrolledCount: 3,
      status: 'OPEN',
      isRegistrationOpen: true,
      startsAt: '2099-12-10T08:30:00-04:00',
      endsAt: '2099-12-10T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 701,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-10',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital Cochabamba',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: null,
        },
      ],
    };

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [activeSession]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const cancelBtn = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Cancelar programación'),
    ) as HTMLButtonElement | undefined;
    expect(cancelBtn).toBeTruthy();
    cancelBtn!.click();
    fixture.detectChanges();

    const confirmDialog = [...root.querySelectorAll('dialog')].find((d) =>
      d.textContent?.includes('Confirmar cancelación'),
    );
    expect(confirmDialog).toBeTruthy();
    expect(confirmDialog?.textContent).toContain('Módulo de Liderazgo y Servicio');

    const reasonInput = confirmDialog?.querySelector('#cancel-session-reason') as HTMLInputElement | null;
    expect(reasonInput).toBeTruthy();
    reasonInput!.value = 'Cambio de calendario distrital';
    reasonInput!.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const confirmBtn = [...(confirmDialog?.querySelectorAll('button') ?? [])].find((b) =>
      b.textContent?.includes('Confirmar cancelación'),
    ) as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    const req = http.expectOne('/api/v1/admin/sessions/90/cancel');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'Cambio de calendario distrital' });

    req.flush({
      ...activeSession,
      status: 'CANCELLED',
      isRegistrationOpen: false,
      isEditable: false,
    });
    fixture.detectChanges();

    expect(root.textContent).toContain('Cancelado');
    expect(root.textContent).toContain('programación cancelada');
    expect(
      [...root.querySelectorAll('button')].find((b) => b.textContent?.includes('Editar programación')),
    ).toBeUndefined();
    const lockedBtn = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Edición bloqueada'),
    ) as HTMLButtonElement | undefined;
    expect(lockedBtn?.disabled).toBe(true);
  });

  it('muestra el rechazo del servidor y conserva la programación si ya tiene asistencia anotada', () => {
    const session = {
      id: 90,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: 20,
      enrolledCount: 3,
      status: 'OPEN',
      isRegistrationOpen: true,
      startsAt: '2099-12-10T08:30:00-04:00',
      endsAt: '2099-12-10T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 701,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-10',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital Cochabamba',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: null,
        },
      ],
    };
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [session]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>('[data-testid="cancel-programming"] button')!.click();
    fixture.detectChanges();
    const form = root.querySelector('#cancel-session-reason')!.closest('form')!;
    form.dispatchEvent(new Event('submit', { cancelable: true }));

    const detail = 'Motivo del rechazo enviado por el servidor';
    http
      .expectOne('/api/v1/admin/sessions/90/cancel')
      .flush({ status: 409, detail }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    expect(form.querySelector('[role="alert"]')?.textContent?.trim()).toBe(detail);
    expect(root.querySelector('[data-testid="edit-programming"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="cancel-programming"]')).not.toBeNull();
  });

  it('cancela una sola sesión y conserva editables las demás', () => {
    const schedule = (id: number, partNumber: number, sessionDate: string) => ({
      id,
      partNumber,
      partTitle: null,
      sessionDate,
      startTime: '08:30:00',
      endTime: '12:30:00',
      facilityId: null,
      facilityName: null,
      customLocation: null,
      modality: 'IN_PERSON',
      status: 'SCHEDULED',
      cancelledAt: null as string | null,
      cancelledBy: null as string | null,
      cancellationReason: null as string | null,
      instructor: {
        type: 'EXTERNAL',
        fullName: 'Dra. Elena Morales',
        phone: '70712345',
        institution: null,
        personId: null,
        userId: null,
        partNumber,
      },
    });
    const schedules = [
      schedule(801, 1, '2099-12-10'),
      schedule(802, 2, '2099-12-11'),
      schedule(803, 3, '2099-12-12'),
    ];
    const programming = {
      id: 95,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: 20,
      enrolledCount: 3,
      status: 'OPEN',
      isRegistrationOpen: true,
      startsAt: '2099-12-10T08:30:00-04:00',
      endsAt: '2099-12-12T12:30:00-04:00',
      isEditable: true,
      schedules,
    };
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [programming]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const cancelButtons = () =>
      root.querySelectorAll<HTMLElement>('[data-testid="cancel-schedule"] button');
    expect(cancelButtons().length).toBe(3);

    cancelButtons()[1]!.click();
    fixture.detectChanges();
    root.querySelector<HTMLElement>('[data-testid="reason-dialog-confirm"] button')!.click();
    const cancel = http.expectOne('/api/v1/admin/sessions/95/schedules/802/cancel');
    expect(cancel.request.method).toBe('POST');
    cancel.flush({
      ...programming,
      schedules: [
        schedules[0],
        { ...schedules[1], status: 'CANCELLED', cancelledAt: '2099-12-01T12:00:00Z', cancelledBy: 'Sara Vidal' },
        schedules[2],
      ],
    });
    fixture.detectChanges();

    expect(root.querySelectorAll('[data-testid="schedule-cancelled"]').length).toBe(1);
    expect(cancelButtons().length).toBe(2);

    // Al editar, la cancelada no se envía y conserva su número de parte.
    root.querySelector<HTMLElement>('[data-testid="edit-programming"] button')!.click();
    fixture.detectChanges();
    const modality = root.querySelector<HTMLSelectElement>('#extra-block-0-modality')!;
    modality.value = 'VIRTUAL';
    modality.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    root
      .querySelector('app-training-catalog-session-modal form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    const saved = http.expectOne({ method: 'PUT', url: '/api/v1/admin/sessions/95' });
    expect(
      saved.request.body.schedules.map(
        (block: { id: number; partNumber: number; modality: string }) => [
          block.id,
          block.partNumber,
          block.modality,
        ],
      ),
    ).toEqual([
      [801, 1, 'IN_PERSON'],
      [803, 3, 'VIRTUAL'],
    ]);
    saved.flush(programming);
  });

  it('muestra error RFC 7807 en el diálogo de cancelación cuando el servidor responde 409 Conflict', () => {
    const activeSession = {
      id: 91,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      capacity: 20,
      enrolledCount: 1,
      status: 'OPEN',
      isRegistrationOpen: true,
      startsAt: '2099-12-10T08:30:00-04:00',
      endsAt: '2099-12-10T12:30:00-04:00',
      isEditable: true,
      schedules: [
        {
          id: 702,
          partNumber: 1,
          partTitle: null,
          sessionDate: '2099-12-10',
          startTime: '08:30:00',
          endTime: '12:30:00',
          facilityId: 5,
          facilityName: 'Casa Distrital Cochabamba',
          customLocation: null,
          modality: 'IN_PERSON',
          status: 'SCHEDULED',
          cancelledAt: null,
          cancelledBy: null,
          cancellationReason: null,
          instructor: null,
        },
      ],
    };

    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();
    flushCatalog(facilities, [activeSession]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const cancelBtn = [...root.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Cancelar programación'),
    ) as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();

    const confirmDialog = [...root.querySelectorAll('dialog')].find((d) =>
      d.textContent?.includes('Confirmar cancelación'),
    )!;
    const confirmBtn = [...confirmDialog.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Confirmar cancelación'),
    ) as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    http.expectOne('/api/v1/admin/sessions/91/cancel').flush(
      {
        title: 'Conflicto en la Operación',
        status: 409,
        detail: 'No se puede cancelar una programación que ya finalizó.',
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(confirmDialog.querySelector('[role="alert"]')?.textContent).toContain('ya finalizó');
  });
});
