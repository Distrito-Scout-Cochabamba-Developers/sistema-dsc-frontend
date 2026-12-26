import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import type { MyCapabilities } from '@core/models/capabilities.models';
import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import { CapabilitiesService } from './capabilities.service';

const URL = '/api/v1/me/capabilities';
const ALL: MyCapabilities = { canAdvise: true, canReview: true, canTakeAttendance: true };
const NONE: MyCapabilities = { canAdvise: false, canReview: false, canTakeAttendance: false };

describe('CapabilitiesService', () => {
  let service: CapabilitiesService;
  let auth: AuthSessionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthSessionService);
    http = TestBed.inject(HttpTestingController);
    service = TestBed.inject(CapabilitiesService);
  });

  afterEach(() => http.verify());

  async function settle(): Promise<void> {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
  }

  async function signIn(id: number): Promise<void> {
    auth.applyAuthenticatedProfile({
      id,
      personId: id,
      username: `u${id}`,
      email: `u${id}@example.test`,
      roles: [],
      displayName: `u${id}`,
    });
    await settle();
  }

  async function answer(body: MyCapabilities): Promise<void> {
    http.expectOne(URL).flush(body);
    await settle();
  }

  const shown = (): MyCapabilities => ({
    canAdvise: service.canAdvise(),
    canReview: service.canReview(),
    canTakeAttendance: service.canTakeAttendance(),
  });

  it('sin sesión no consulta', async () => {
    await settle();

    http.expectNone(URL);
    expect(shown()).toEqual(NONE);
  });

  it('consulta una vez por usuario y no concede nada hasta la respuesta', async () => {
    await signIn(1);
    expect(shown()).toEqual(NONE);

    await answer({ ...NONE, canReview: true });
    expect(shown()).toEqual({ ...NONE, canReview: true });

    await signIn(1);
    http.expectNone(URL);
  });

  it.each([404, 500])('si falla (%i) no concede nada ni avisa', async (status) => {
    await signIn(1);
    http.expectOne(URL).flush(null, { status, statusText: 'Error' });
    await settle();

    expect(shown()).toEqual(NONE);
    expect(TestBed.inject(NotificationToastService).toasts()).toEqual([]);
  });

  it('al cerrar sesión olvida las funciones', async () => {
    await signIn(1);
    await answer(ALL);

    auth.clearSession();

    expect(shown()).toEqual(NONE);
  });

  it('con otro usuario no muestra las del anterior, tampoco si su consulta falla', async () => {
    await signIn(1);
    await answer(ALL);

    const change = signIn(2);
    expect(shown()).toEqual(NONE);
    await change;
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(shown()).toEqual(NONE);
  });

  it('cancela la consulta pendiente del usuario anterior', async () => {
    await signIn(1);
    const previous = http.expectOne(URL);

    await signIn(2);

    expect(previous.cancelled).toBe(true);
    await answer(NONE);
  });

  it('al actualizar conserva lo conocido mientras carga y si falla', async () => {
    await signIn(1);
    await answer({ ...NONE, canAdvise: true });

    service.refresh();
    await settle();
    expect(service.canAdvise()).toBe(true);
    await answer(ALL);
    expect(shown()).toEqual(ALL);

    service.refresh();
    await settle();
    http.expectOne(URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(shown()).toEqual(ALL);
  });
});
