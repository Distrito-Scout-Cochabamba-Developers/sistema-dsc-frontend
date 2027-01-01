import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { LeaderRegistrationService } from './leader-registration.service';

describe('LeaderRegistrationService', () => {
  const participants = '/api/v1/secretariat/participants';
  const query = { ci: '5556667', extension: 'CB' };
  const leader = { firstName: 'Ana', lastName: 'Prueba', phone: '70000000', email: 'a@b.test' };
  let service: LeaderRegistrationService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(LeaderRegistrationService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  function expectPost(url: string, body: unknown): void {
    const { request } = http.expectOne({ method: 'POST', url });
    expect(request.body).toEqual(body);
  }

  it('consulta la identidad en el cuerpo, nunca en la URL', () => {
    service.findCandidate(query).subscribe();
    expectPost(`${participants}/promotion-candidate`, query);
    service.findPerson(query).subscribe();
    expectPost(`${participants}/lookup`, query);
  });

  it('promueve a la persona consultada', () => {
    service.promote(8, query, leader).subscribe();
    expectPost(`${participants}/8/promotion`, { ...query, ...leader });
  });

  it('registra a una persona existente o nueva', () => {
    service.register(8, query, leader).subscribe();
    expectPost(`${participants}/leaders?personId=8`, { ...query, ...leader });
    service.register(null, query, leader).subscribe();
    expectPost(`${participants}/leaders`, { ...query, ...leader });
  });

  it('reintenta la invitación sin repetir el alta', () => {
    service.retryInvitation(13).subscribe();
    expectPost('/api/v1/secretariat/invitations/standalone/13/retry', null);
  });
});
