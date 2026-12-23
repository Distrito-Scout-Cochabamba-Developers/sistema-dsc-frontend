import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import { routes } from './app.routes';
import {
  ACCEPTED_REVIEW_ASSIGNMENT,
  FIRST_SUBMISSION,
  READY_BOOKLET,
  SUBMITTED_BOOKLET,
} from './features/booklet/booklet.fixtures';
import { PENDING_INVITATION } from './features/review-commission/review-commission.fixtures';

const ASSIGNMENTS_URL = '/api/v1/me/review-assignments';
const BOOKLET_URL = '/api/v1/booklets/5';
const SUBMISSIONS_URL = `${BOOKLET_URL}/submissions`;
const MY_INVITATIONS_URL = '/api/v1/me/review-commission/invitations';
const UNDER_REVIEW = { ...FIRST_SUBMISSION, status: 'UNDER_REVIEW', review: null };

/** Respuestas de la API por ruta; lo demás responde una lista vacía. */
const RESPONSES: Readonly<Record<string, unknown>> = {
  '/api/v1/me/booklets': { start: { canStart: true, levelName: 'IM I-II' }, booklets: [] },
  '/api/v1/training-advisors': [{ personId: 11, fullName: 'Rita Paz' }],
  [ASSIGNMENTS_URL]: [ACCEPTED_REVIEW_ASSIGNMENT],
  [BOOKLET_URL]: SUBMITTED_BOOKLET,
  [SUBMISSIONS_URL]: [UNDER_REVIEW],
  [MY_INVITATIONS_URL]: [PENDING_INVITATION],
  '/api/v1/me/training-history': { leader: { personId: 7, fullName: 'Luis Paz' }, modules: [] },
};

/** Abrir una notificación cuyo enlace es la ruta ya abierta debe mostrar datos nuevos. */
// La primera navegación compila las rutas diferidas y puede tardar en una máquina cargada.
describe('volver a abrir la ruta actual', { timeout: 20_000 }, () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 7,
      username: 'x',
      email: 'x@example.test',
      roles: ['DISTRICT_TRAINING_MANAGER'],
      displayName: 'x',
    });
  });

  async function settle(): Promise<void> {
    harness.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  }

  /** Responde lo pendiente, también lo que se pida a raíz de cada respuesta. */
  async function respondAll(responses = RESPONSES): Promise<string[]> {
    const asked: string[] = [];
    for (let round = 0; round < 5; round++) {
      await settle();
      for (const request of http.match(() => true)) {
        asked.push(request.request.url);
        // Copia: la API nunca devuelve el mismo objeto.
        request.flush(structuredClone(responses[request.request.url] ?? []) as object);
      }
    }
    await settle();
    return asked;
  }

  async function open(url: string, responses = RESPONSES): Promise<void> {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    root = harness.fixture.nativeElement as HTMLElement;
    await respondAll(responses);
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  async function typeObservation(): Promise<void> {
    const textarea = observation()!;
    textarea.value = 'Texto sin guardar';
    textarea.dispatchEvent(new Event('input'));
    await settle();
  }

  const observation = () => root.querySelector<HTMLTextAreaElement>('#observation-file-1');

  it.each([
    ['/formacion/cuadernillo', '/api/v1/me/booklets'],
    ['/formacion/cuadernillo/5/envios?envio=300', SUBMISSIONS_URL],
    ['/formacion/asesorias?solicitud=90', '/api/v1/me/advisories'],
    ['/formacion/revisiones?asignacion=401', ASSIGNMENTS_URL],
    ['/formacion/revisiones/300', SUBMISSIONS_URL],
    ['/formacion/vinculos', '/api/v1/advisories'],
    ['/formacion/confirmacion-niveles', '/api/v1/level-confirmations/pending'],
    ['/formacion/comision-revisora', '/api/v1/review-commission/members'],
    ['/formacion/comision-revisora/invitacion', MY_INVITATIONS_URL],
    ['/formacion/historial', '/api/v1/me/training-history'],
    ['/perfil/historial', '/api/v1/me/branch-history'],
  ])('%s vuelve a pedir sus datos', async (url, dataUrl) => {
    await open(url);

    await harness.navigateByUrl(url);

    expect(await respondAll()).toContain(dataUrl);
  });

  it('conserva el texto de la revisión al actualizar', async () => {
    await open('/formacion/revisiones/300');
    await typeObservation();

    await harness.navigateByUrl('/formacion/revisiones/300');
    await respondAll();

    expect(observation()?.value).toBe('Texto sin guardar');
  });

  it('conserva la rama confirmada mientras siga siendo la misma', async () => {
    const url = '/formacion/cuadernillo/5/envios';
    const responses = { ...RESPONSES, [BOOKLET_URL]: READY_BOOKLET, [SUBMISSIONS_URL]: [] };
    const confirmation = () => byTestId('branch-confirm')!.querySelector('input')!;
    await open(url, responses);
    confirmation().click();
    await settle();

    await harness.navigateByUrl(url);
    await respondAll(responses);

    expect(confirmation().checked).toBe(true);
  });

  it('si la actualización falla conserva los datos y el texto, y avisa', async () => {
    await open('/formacion/revisiones/300');
    await typeObservation();

    await harness.navigateByUrl('/formacion/revisiones/300');
    await settle();
    http.expectOne(ASSIGNMENTS_URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(observation()?.value).toBe('Texto sin guardar');
    expect(TestBed.inject(NotificationToastService).toasts().map(({ kind }) => kind)).toEqual([
      'error',
    ]);
  });

  it('si la actualización responde 403 deja de mostrar los datos', async () => {
    await open('/formacion/cuadernillo/5/envios');

    await harness.navigateByUrl('/formacion/cuadernillo/5/envios');
    await settle();
    http.expectOne(SUBMISSIONS_URL);
    http.expectOne(BOOKLET_URL).flush({}, { status: 403, statusText: 'Forbidden' });
    await settle();

    expect(byTestId('submissions-booklet')).toBeNull();
    expect(byTestId('state-card')).not.toBeNull();
  });

  it('conserva la elección de asesor que se estaba haciendo', async () => {
    await open('/formacion/cuadernillo');
    byTestId('empty-state-action')!.querySelector('button')!.click();
    await respondAll();
    const search = root.querySelector('[role="combobox"]');
    expect(search).not.toBeNull();

    await harness.navigateByUrl('/formacion/cuadernillo');
    await respondAll();

    expect(root.querySelector('[role="combobox"]')).toBe(search);
  });

  it('muestra una invitación nueva después de responder la anterior', async () => {
    const url = '/formacion/comision-revisora/invitacion';
    await open(url);
    byTestId('invitation-accept')!.querySelector('button')!.click();
    await settle();
    http
      .expectOne(`/api/v1/review-commission/invitations/${PENDING_INVITATION.id}/accept`)
      .flush({});
    await settle();
    expect(byTestId('invitation-result')).not.toBeNull();

    await harness.navigateByUrl(url);
    await respondAll({ ...RESPONSES, [MY_INVITATIONS_URL]: [] });
    expect(byTestId('invitation-result')).not.toBeNull();

    await harness.navigateByUrl(url);
    await respondAll({ ...RESPONSES, [MY_INVITATIONS_URL]: [{ ...PENDING_INVITATION, id: 99 }] });
    expect(byTestId('invitation')).not.toBeNull();
  });
});
