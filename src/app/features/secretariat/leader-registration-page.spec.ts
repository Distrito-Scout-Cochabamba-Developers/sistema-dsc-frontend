import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthSessionService } from '@core/services/auth-session.service';
import { LeaderRegistrationPage } from './leader-registration-page';

describe('Alta y promoción de dirigentes', () => {
  const path = '/api/v1/secretariat/participants';
  const person = {
    personId: 8,
    firstName: 'Ana',
    lastName: 'Prueba',
    extension: 'CB',
    phone: '70000000',
    hasAccount: false,
    roverParticipationCount: 2,
  };
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'secretaria',
      displayName: 'Secretaría',
      email: 'sec@example.test',
      roles: ['DISTRICT_SECRETARY'],
    });
  });
  afterEach(() => http.verify());

  function lookup(response: object) {
    const fixture = TestBed.createComponent(LeaderRegistrationPage);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const ci = root.querySelector<HTMLInputElement>('input[name=ci]')!;
    ci.value = '5556667';
    ci.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    ci.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    const request = http.expectOne(path + '/lookup');
    expect(request.request.body).toEqual({ ci: '5556667', extension: null });
    request.flush(response);
    fixture.detectChanges();
    return { root, fixture };
  }

  it('presenta las participaciones, confirma solo una promoción y limpia los datos', () => {
    const { root, fixture } = lookup(person);
    expect(root.textContent).toContain('2 inscripciones');
    expect(root.querySelector<HTMLInputElement>('input[name=phone]')!.value).toBe(person.phone);
    const email = root.querySelector<HTMLInputElement>('input[name=email]')!;
    email.value = 'ana@example.test';
    email.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    email.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    const request = http.expectOne(path + '/8/promotion');
    expect(request.request.body).toEqual({
      ci: '5556667',
      extension: 'CB',
      firstName: 'Ana',
      lastName: 'Prueba',
      phone: '70000000',
      email: 'ana@example.test',
    });
    request.flush({ invitation: 'SENT', invitationId: 3 });
    fixture.detectChanges();
    expect(root.textContent).toContain('Promoción confirmada');
    expect(root.textContent).not.toContain('Ana');
  });

  it('bloquea una cuenta existente', () => {
    const { root } = lookup({ ...person, hasAccount: true });
    expect(root.textContent).toContain('ya tiene una cuenta');
    expect(root.querySelector('input[name=email]')).toBeNull();
  });

  it('ofrece el alta normal cuando falta evidencia de participación', () => {
    const { root, fixture } = lookup({ ...person, roverParticipationCount: 0 });
    expect(root.textContent).toContain('No hay participaciones');
    [...root.querySelectorAll('button')]
      .find((b) => b.textContent?.includes('Registrar dirigente'))!
      .click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Registrar y enviar invitación');
    expect(root.textContent).not.toContain('Promover y enviar invitación');
    const email = root.querySelector<HTMLInputElement>('input[name=email]')!;
    email.value = 'ana@example.test';
    email.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    const request = http.expectOne(path + '/leaders?personId=8');
    request.flush({ invitation: 'PENDING', invitationId: 5 });
    fixture.detectChanges();
    expect(root.textContent).toContain('pendiente de envío');
    expect(root.textContent).toContain('invitación #5');
  });
});
