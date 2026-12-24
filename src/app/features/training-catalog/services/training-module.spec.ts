import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { TrainingModuleService } from './training-module';

describe('TrainingModuleService', () => {
  let http: HttpTestingController;
  let service: TrainingModuleService;

  const sample = {
    id: 1,
    name: 'Módulo de Liderazgo y Servicio',
    description: 'Taller',
    trainingLines: [{ id: 1, code: 'AE', name: 'Adultos en el Escultismo', description: null }],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(TrainingModuleService);
  });

  afterEach(() => {
    http.verify();
  });

  it('GET /api/v1/admin/modules', () => {
    service.list().subscribe((items) => {
      expect(items[0]?.name).toBe('Módulo de Liderazgo y Servicio');
    });

    const req = http.expectOne('/api/v1/admin/modules');
    expect(req.request.method).toBe('GET');
    req.flush([sample]);
  });

  it('POST /api/v1/admin/modules', () => {
    const body = {
      name: 'Nuevo',
      description: '',
      trainingLineCodes: ['AE'],
    };
    service.create(body).subscribe((dto) => {
      expect(dto.name).toBe('Nuevo');
    });

    const req = http.expectOne('/api/v1/admin/modules');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ ...sample, name: 'Nuevo' });
  });

  it('PUT /api/v1/admin/modules/{id}', () => {
    const body = {
      name: 'Actualizado',
      description: 'x',
      trainingLineCodes: ['PJ'],
    };
    service.update(1, body).subscribe((dto) => {
      expect(dto.name).toBe('Actualizado');
    });

    const req = http.expectOne('/api/v1/admin/modules/1');
    expect(req.request.method).toBe('PUT');
    req.flush({ ...sample, name: 'Actualizado' });
  });

  it('POST /api/v1/admin/modules/{id}/sessions', () => {
    const body = {
      statusCode: 'OPEN',
      isRegistrationOpen: true,
      schedules: [
        {
          sessionDate: '2026-12-01',
          startTime: '08:30:00',
          endTime: '12:30:00',
          partNumber: 1,
          modality: 'IN_PERSON' as const,
          instructor: { type: 'INTERNAL' as const, userId: 5, personId: 5 },
        },
      ],
    };
    service.createSession(1, body).subscribe();
    const req = http.expectOne('/api/v1/admin/modules/1/sessions');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ id: 10 });
  });

  it('GET /api/v1/admin/facilities', () => {
    const facilities = [
      {
        id: 5,
        code: 'CASA',
        name: 'Casa Distrital',
        physicalAddress: 'Av. Heroínas',
        capacity: 40,
        facilityTypeCode: 'SEDE',
        facilityTypeName: 'Sede distrital',
      },
    ];
    service.listFacilities().subscribe((items) => {
      expect(items).toEqual(facilities);
    });

    const req = http.expectOne('/api/v1/admin/facilities');
    expect(req.request.method).toBe('GET');
    req.flush(facilities);
  });

  it('GET /api/v1/admin/instructors/candidates?search=...', () => {
    service.searchInstructorCandidates('Daniel').subscribe((items) => {
      expect(items[0]?.fullName).toBe('Daniel Vargas');
    });

    const req = http.expectOne('/api/v1/admin/instructors/candidates?search=Daniel');
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        userId: 5,
        personId: 5,
        fullName: 'Daniel Vargas',
        email: 'daniel.vargas@example.test',
        roles: ['ADULT_RESOURCES_COORDINATOR'],
      },
    ]);
  });

  it('GET /api/v1/admin/sessions', () => {
    const mockSessions = [
      {
        id: 10,
        trainingModuleId: 1,
        moduleName: 'Módulo de Liderazgo y Servicio',
        schedules: [],
        capacity: 20,
        enrolledCount: 2,
        status: 'SCHEDULED',
        isRegistrationOpen: true,
        startsAt: '2026-12-05T08:30:00-04:00',
        endsAt: '2026-12-05T12:30:00-04:00',
        isEditable: true,
      },
    ];

    service.listSessions().subscribe((items) => {
      expect(items).toEqual(mockSessions);
    });
    const allReq = http.expectOne('/api/v1/admin/sessions');
    expect(allReq.request.method).toBe('GET');
    allReq.flush(mockSessions);
  });

  it('PUT /api/v1/admin/sessions/{id}', () => {
    const body = {
      isRegistrationOpen: true,
      capacity: 15,
      schedules: [
        {
          id: 50,
          sessionDate: '2099-12-06',
          startTime: '09:00:00',
          endTime: '13:00:00',
          partNumber: 1,
          modality: 'IN_PERSON' as const,
          instructor: { type: 'INTERNAL' as const, userId: 5, personId: 5 },
        },
      ],
    };

    service.updateSession(10, body).subscribe((updated) => {
      expect(updated.id).toBe(10);
      expect(updated.capacity).toBe(15);
    });

    const req = http.expectOne('/api/v1/admin/sessions/10');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(body);
    req.flush({
      id: 10,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      schedules: [],
      capacity: 15,
      enrolledCount: 2,
      status: 'SCHEDULED',
      isRegistrationOpen: true,
      startsAt: '2099-12-06T09:00:00-04:00',
      endsAt: '2099-12-06T13:00:00-04:00',
      isEditable: true,
    });
  });

  it('POST /api/v1/admin/sessions/{id}/schedules/{scheduleId}/cancel con motivo opcional', () => {
    service.cancelSchedule(10, 50, '  Lluvia  ').subscribe();
    service.cancelSchedule(10, 51).subscribe();

    const url = '/api/v1/admin/sessions/10/schedules';
    const withReason = http.expectOne({ method: 'POST', url: `${url}/50/cancel` });
    expect(withReason.request.body).toEqual({ reason: 'Lluvia' });
    withReason.flush({});
    const withoutReason = http.expectOne({ method: 'POST', url: `${url}/51/cancel` });
    expect(withoutReason.request.body).toEqual({});
    withoutReason.flush({});
  });

  it('POST /api/v1/admin/sessions/{id}/cancel con motivo opcional', () => {
    service.cancelSession(10, '  Clima adverso  ').subscribe((cancelled) => {
      expect(cancelled.id).toBe(10);
      expect(cancelled.status).toBe('CANCELLED');
      expect(cancelled.isEditable).toBe(false);
    });

    const req = http.expectOne('/api/v1/admin/sessions/10/cancel');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ reason: 'Clima adverso' });
    req.flush({
      id: 10,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      schedules: [],
      capacity: 15,
      enrolledCount: 2,
      status: 'CANCELLED',
      isRegistrationOpen: false,
      startsAt: '2099-12-06T09:00:00-04:00',
      endsAt: '2099-12-06T13:00:00-04:00',
      isEditable: false,
    });

    service.cancelSession(11).subscribe();
    const emptyReq = http.expectOne('/api/v1/admin/sessions/11/cancel');
    expect(emptyReq.request.method).toBe('POST');
    expect(emptyReq.request.body).toEqual({});
    emptyReq.flush({
      id: 11,
      trainingModuleId: 1,
      moduleName: 'Módulo de Liderazgo y Servicio',
      schedules: [],
      capacity: 15,
      enrolledCount: 0,
      status: 'CANCELLED',
      isRegistrationOpen: false,
      startsAt: '2099-12-06T09:00:00-04:00',
      endsAt: '2099-12-06T13:00:00-04:00',
      isEditable: false,
    });
  });
});
