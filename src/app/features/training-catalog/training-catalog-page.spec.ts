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

  function flushCatalog(facilityItems = facilities): void {
    http.expectOne('/api/v1/admin/modules').flush([sample]);
    http.expectOne('/api/v1/admin/training-lines').flush(lines);
    http.expectOne('/api/v1/admin/facilities').flush(facilityItems);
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

  it('muestra el detail de Problem Details si el GET falla', () => {
    const fixture = TestBed.createComponent(TrainingCatalogPage);
    fixture.detectChanges();

    const modulesReq = http.expectOne('/api/v1/admin/modules');
    const linesReq = http.expectOne('/api/v1/admin/training-lines');
    const facilitiesReq = http.expectOne('/api/v1/admin/facilities');
    linesReq.flush([]);
    facilitiesReq.flush([]);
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
      instructor: {
        type: 'INTERNAL',
        userId: 5,
        personId: 5,
      },
    });
    req.flush({ id: 99, status: 'SCHEDULED' });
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
    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('disertante');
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

    expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('teléfono');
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
      expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('pasada');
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
      expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('pasada');
      http.expectNone('/api/v1/admin/modules/1/sessions');

      // 3. Bloque adicional incompleto
      start.value = '11:00';
      start.dispatchEvent(new Event('input'));
      const addBlockBtn = [...sessionDialog.querySelectorAll('button')].find((button) =>
        button.textContent?.includes('Añadir otro bloque'),
      )!;
      addBlockBtn.click();
      fixture.detectChanges();

      const extraDate = sessionDialog.querySelector('#extra-block-0-date') as HTMLInputElement;
      expect(extraDate).not.toBeNull();
      extraDate.value = '';
      extraDate.dispatchEvent(new Event('input'));
      publish.click();
      fixture.detectChanges();
      expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('Completa');
      http.expectNone('/api/v1/admin/modules/1/sessions');

      // 4. Rango horario inválido (fin <= inicio) en bloque extra
      extraDate.value = '2026-12-02';
      extraDate.dispatchEvent(new Event('input'));
      const extraStart = sessionDialog.querySelector('#extra-block-0-start') as HTMLInputElement;
      const extraEnd = sessionDialog.querySelector('#extra-block-0-end') as HTMLInputElement;
      extraStart.value = '16:00';
      extraStart.dispatchEvent(new Event('input'));
      extraEnd.value = '14:00';
      extraEnd.dispatchEvent(new Event('input'));
      publish.click();
      fixture.detectChanges();
      expect(sessionDialog.querySelector('[role="alert"]')?.textContent).toContain('posterior');
      http.expectNone('/api/v1/admin/modules/1/sessions');
    } finally {
      vi.useRealTimers();
    }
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
    fixture.detectChanges();
  });

  it('valida cupo negativo antes de enviar y muestra error HTTP 403 si Secretaría supera la sede', () => {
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

    capacityInput.value = '40';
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
    fixture.detectChanges();
  });
});
