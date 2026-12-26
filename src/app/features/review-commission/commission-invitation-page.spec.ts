import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { CapabilitiesService } from '@core/services/capabilities.service';

import { CommissionInvitationPage } from './commission-invitation-page';
import { OVERDUE_INVITATION, PENDING_INVITATION } from './review-commission.fixtures';
import type { MembershipDto } from './review-commission.models';

const MINE_URL = '/api/v1/me/review-commission/invitations';
const CAPABILITIES_URL = '/api/v1/me/capabilities';
const ANSWER_URL = `/api/v1/review-commission/invitations/${PENDING_INVITATION.id}`;

/** jsdom no implementa `showModal()` ni `close()`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype;
  proto.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  proto.close ??= function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}

describe('CommissionInvitationPage', () => {
  let fixture: ComponentFixture<CommissionInvitationPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(polyfillDialog);

  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(CommissionInvitationPage);
    root = fixture.nativeElement as HTMLElement;
    await settle();
  });

  afterEach(() => {
    vi.useRealTimers();
    http.verify();
  });

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();
  }

  async function load(invitations: readonly MembershipDto[]): Promise<void> {
    http.expectOne(MINE_URL).flush(invitations);
    await settle();
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  async function click(testId: string): Promise<void> {
    byTestId(testId)!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
  }

  function result(): string | null {
    return byTestId('invitation-result')?.getAttribute('data-result') ?? null;
  }

  it('muestra quién invita y las dos respuestas', async () => {
    await load([PENDING_INVITATION]);

    expect(byTestId('invitation')!.textContent).toContain('Marta Ríos');
    expect(byTestId('invitation-accept')).not.toBeNull();
    expect(byTestId('invitation-reject')).not.toBeNull();
  });

  it('acepta la invitación', async () => {
    await load([PENDING_INVITATION]);

    await click('invitation-accept');
    http
      .expectOne({ method: 'POST', url: `${ANSWER_URL}/accept` })
      .flush({ ...PENDING_INVITATION, status: 'ACCEPTED' });
    await settle();

    expect(result()).toBe('accepted');
    expect(byTestId('invitation')).toBeNull();
  });

  it('al aceptar actualiza las funciones de la persona, que ya puede revisar', async () => {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'ana',
      email: 'ana@example.test',
      roles: [],
      displayName: 'ana',
    });
    const none = { canAdvise: false, canReview: false, canTakeAttendance: false };
    await settle();
    http.expectOne(CAPABILITIES_URL).flush(none);
    await load([PENDING_INVITATION]);

    await click('invitation-accept');
    http.expectOne(`${ANSWER_URL}/accept`).flush({ ...PENDING_INVITATION, status: 'ACCEPTED' });
    await settle();
    http.expectOne(CAPABILITIES_URL).flush({ ...none, canReview: true });
    await settle();

    expect(TestBed.inject(CapabilitiesService).canReview()).toBe(true);
  });

  it('rechaza solo después de confirmar', async () => {
    await load([PENDING_INVITATION]);

    await click('invitation-reject');
    http.expectNone(`${ANSWER_URL}/reject`);
    expect(root.querySelector('dialog[open]')).not.toBeNull();

    await click('invitation-reject-confirm');
    http
      .expectOne({ method: 'POST', url: `${ANSWER_URL}/reject` })
      .flush({ ...PENDING_INVITATION, status: 'REJECTED' });
    await settle();

    expect(result()).toBe('rejected');
    expect(byTestId('invitation')).toBeNull();
  });

  it.each([404, 409])(
    'si ya no se puede responder (%i) muestra el motivo de la API, actualiza y quita las respuestas',
    async (status) => {
      await load([PENDING_INVITATION]);
      await click('invitation-accept');

      http
        .expectOne(`${ANSWER_URL}/accept`)
        .flush({ detail: 'Motivo de la API.' }, { status, statusText: 'Rejected' });
      await settle();
      await load([]);

      expect(result()).toBe('unavailable');
      expect(byTestId('invitation-result')!.textContent).toContain('Motivo de la API.');
      expect(byTestId('invitation-accept')).toBeNull();
      expect(root.querySelector('dialog[open]')).toBeNull();
    },
  );

  it('conserva el motivo aunque falle la actualización posterior', async () => {
    await load([PENDING_INVITATION]);
    await click('invitation-accept');
    http
      .expectOne(`${ANSWER_URL}/accept`)
      .flush({ detail: 'Motivo de la API.' }, { status: 409, statusText: 'Conflict' });
    await settle();

    http.expectOne(MINE_URL).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(byTestId('invitation-result')!.textContent).toContain('Motivo de la API.');
  });

  it('ante un fallo pasajero conserva la invitación para reintentar', async () => {
    await load([PENDING_INVITATION]);
    await click('invitation-accept');

    http.expectOne(`${ANSWER_URL}/accept`).flush(null, { status: 503, statusText: 'Unavailable' });
    await settle();

    expect(byTestId('invitation-error')).not.toBeNull();
    expect(byTestId('invitation-accept')!.querySelector('button')!.disabled).toBe(false);
  });

  it('una invitación con el plazo terminado se muestra vencida, sin respuestas', async () => {
    await load([OVERDUE_INVITATION]);

    expect(result()).toBe('expired');
    expect(byTestId('invitation-accept')).toBeNull();
  });

  describe('si vence con la pantalla abierta', () => {
    const untilExpiry = (invitation: MembershipDto) => Date.parse(invitation.expiresAt) - Date.now();

    async function elapse(ms: number): Promise<void> {
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    }

    it('quita las respuestas y cierra la confirmación al llegar el vencimiento', async () => {
      await load([PENDING_INVITATION]);
      await click('invitation-reject');

      await elapse(untilExpiry(PENDING_INVITATION) - 1000);
      expect(byTestId('invitation')).not.toBeNull();

      await elapse(1000);
      expect(result()).toBe('expired');
      expect(root.querySelector('dialog[open]')).toBeNull();
    });

    it('espera también un plazo mayor que el máximo de setTimeout', async () => {
      const invitation: MembershipDto = {
        ...PENDING_INVITATION,
        expiresAt: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000).toISOString(),
      };
      await load([invitation]);
      await elapse(2 ** 31);
      expect(byTestId('invitation')).not.toBeNull();

      await elapse(untilExpiry(invitation));
      expect(result()).toBe('expired');
    });

    it('revalida al responder si el temporizador no llegó a correr', async () => {
      await load([PENDING_INVITATION]);
      vi.setSystemTime(Date.parse(PENDING_INVITATION.expiresAt) + 1);

      await click('invitation-accept');

      http.expectNone(`${ANSWER_URL}/accept`);
      expect(result()).toBe('expired');
    });

    it('no deja temporizadores al salir', async () => {
      await load([PENDING_INVITATION]);
      await elapse(1000);
      expect(vi.getTimerCount()).toBe(1);

      fixture.destroy();
      await vi.advanceTimersByTimeAsync(1000);

      expect(vi.getTimerCount()).toBe(0);
    });
  });

  it('sin invitaciones pendientes lo explica', async () => {
    await load([]);

    expect(byTestId('empty-state')).not.toBeNull();
    expect(byTestId('invitation')).toBeNull();
  });

  it('si la carga falla permite reintentar', async () => {
    http.expectOne(MINE_URL).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(byTestId('state-card')!.getAttribute('data-variant')).toBe('danger');

    await click('invitation-retry');
    await load([PENDING_INVITATION]);

    expect(byTestId('invitation')).not.toBeNull();
  });
});
