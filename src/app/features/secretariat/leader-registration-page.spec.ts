import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import { LeaderRegistrationPage } from './leader-registration-page';

describe('Alta y promoción de dirigentes', () => {
  const path = '/api/v1/secretariat/participants';
  const retryPath = '/api/v1/secretariat/invitations/standalone/5/retry';
  const person = {
    personId: 8,
    firstName: 'Ana María',
    lastName: 'Prueba Paz',
    registeredFirstName: 'Ana',
    registeredLastName: 'Prueba',
    extension: 'CB',
    phone: '70000000',
  };
  const candidate = {
    person,
    programmings: [
      {
        programmingId: 1,
        moduleName: 'Liderazgo',
        sessions: [{ partNumber: 1, date: '2026-03-10', present: true }],
      },
      {
        programmingId: 2,
        moduleName: 'Primeros auxilios',
        sessions: [{ partNumber: 1, date: '2026-05-10', present: null }],
      },
    ],
  };
  const leader = {
    firstName: 'Ana',
    lastName: 'Prueba',
    phone: '70000000',
    email: 'ana@example.test',
  };

  let http: HttpTestingController;
  let toasts: NotificationToastService;
  let fixture: ComponentFixture<LeaderRegistrationPage>;
  let root: HTMLElement;

  beforeAll(() => {
    // jsdom no implementa `showModal()` ni `close()`.
    const proto = HTMLDialogElement.prototype;
    proto.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    proto.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    toasts = TestBed.inject(NotificationToastService);
    signIn(['DISTRICT_SECRETARY']);
    fixture = TestBed.createComponent(LeaderRegistrationPage);
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  });
  afterEach(() => http.verify());

  function signIn(roles: string[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'secretaria',
      displayName: 'Secretaría',
      email: 'sec@example.test',
      roles,
    });
  }

  const byTestId = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const field = (name: string) => root.querySelector<HTMLInputElement>(`input[name="${name}"]`);

  function click(testId: string): void {
    byTestId(testId)!.querySelector('button')!.click();
    fixture.detectChanges();
  }

  function submit(testId: string): void {
    byTestId(testId)!.dispatchEvent(new Event('submit', { cancelable: true }));
    fixture.detectChanges();
  }

  function respond(url: string, body: object, status = 200): unknown {
    const request = http.expectOne({ method: 'POST', url });
    request.flush(body, { status, statusText: 'Prueba' });
    fixture.detectChanges();
    return request.request.body;
  }

  const problem = (code: string) => ({ type: `urn:dsc:secretariat:${code}` });

  function search(): void {
    const ci = field('ci')!;
    ci.value = '5556667';
    ci.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    submit('registration-search');
  }

  function fillEmailAndConfirm(): void {
    field('email')!.value = leader.email;
    submit('leader-form');
    click('confirm-registration');
  }

  it('muestra las participaciones y promueve solo después de confirmar', () => {
    search();
    expect(respond(`${path}/promotion-candidate`, candidate)).toEqual({
      ci: '5556667',
      extension: null,
    });
    expect(root.querySelectorAll('[data-testid="rover-programming"]')).toHaveLength(2);

    field('email')!.value = leader.email;
    submit('leader-form');
    http.expectNone(`${path}/8/promotion`);
    expect(byTestId('confirm-email')?.textContent).toBe(leader.email);

    click('confirm-registration');
    click('confirm-registration');
    const body = respond(`${path}/8/promotion`, { invitation: 'SENT', invitationId: 3 }, 201);
    expect(body).toEqual({ ci: '5556667', extension: 'CB', ...leader });
    expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['success']);
    expect(byTestId('registration-done')).not.toBeNull();
    expect(byTestId('retry-invitation')).toBeNull();
    expect(root.textContent).not.toContain(person.lastName);
  });

  it('cancelar la confirmación conserva el formulario y no envía nada', () => {
    search();
    respond(`${path}/promotion-candidate`, candidate);
    field('email')!.value = leader.email;
    submit('leader-form');
    click('confirm-cancel');

    expect(root.querySelector('dialog')!.hasAttribute('open')).toBe(false);
    expect(field('email')!.value).toBe(leader.email);
  });

  it('bloquea a una persona con cuenta', () => {
    search();
    respond(`${path}/promotion-candidate`, problem('account-exists'), 409);

    expect(byTestId('account-exists')).not.toBeNull();
    expect(byTestId('leader-form')).toBeNull();
    expect(byTestId('start-registration')).toBeNull();
  });

  it('ofrece el alta normal a una persona registrada sin participaciones', () => {
    search();
    respond(`${path}/promotion-candidate`, problem('no-rover-participation'), 409);
    respond(`${path}/lookup`, person);
    expect(byTestId('not-rover')).not.toBeNull();

    click('start-registration');
    expect(field('phone')!.value).toBe(person.phone);
    fillEmailAndConfirm();
    respond(`${path}/leaders?personId=8`, { invitation: 'SENT', invitationId: 5 }, 201);
    expect(byTestId('registration-done')).not.toBeNull();
  });

  it('registra a una persona que no existe', () => {
    search();
    respond(`${path}/promotion-candidate`, problem('participant-not-found'), 404);
    click('start-registration');
    field('firstName')!.value = leader.firstName;
    field('lastName')!.value = leader.lastName;
    field('phone')!.value = leader.phone;
    fillEmailAndConfirm();

    const body = respond(`${path}/leaders`, { invitation: 'SENT', invitationId: 5 }, 201);
    expect(body).toEqual({ ci: '5556667', extension: null, ...leader });
  });

  it('reintenta el correo pendiente sin repetir el alta', () => {
    search();
    respond(`${path}/promotion-candidate`, candidate);
    fillEmailAndConfirm();
    respond(`${path}/8/promotion`, { invitation: 'PENDING', invitationId: 5 }, 201);

    click('retry-invitation');
    respond(retryPath, {}, 502);
    expect(byTestId('retry-invitation')).not.toBeNull();

    click('retry-invitation');
    respond(retryPath, { invitation: 'SENT' });
    expect(byTestId('retry-invitation')).toBeNull();
    expect(toasts.toasts().map((toast) => toast.kind)).toEqual(['info', 'error', 'success']);
  });

  it('conserva los datos si el correo ya está en uso', () => {
    search();
    respond(`${path}/promotion-candidate`, candidate);
    fillEmailAndConfirm();
    respond(`${path}/8/promotion`, problem('email-in-use'), 409);

    expect(byTestId('registration-error')).not.toBeNull();
    expect(field('email')!.value).toBe(leader.email);
    expect(root.querySelector('dialog')!.hasAttribute('open')).toBe(false);
  });

  it('pide el complemento cuando el Carnet de Identidad es ambiguo', () => {
    search();
    respond(`${path}/promotion-candidate`, problem('extension-required'), 409);

    expect(root.querySelector('#registration-extension')).not.toBeNull();
    expect(field('ci')!.value).toBe('5556667');
  });

  it('descarta los datos personales al perder la sesión', () => {
    search();
    respond(`${path}/promotion-candidate`, candidate);
    signIn([]);
    fixture.detectChanges();
    signIn(['DISTRICT_SECRETARY']);
    fixture.detectChanges();

    expect(byTestId('registration-search')).not.toBeNull();
    expect(root.textContent).not.toContain(person.lastName);
  });
});
