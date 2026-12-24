import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { NotificationToastService } from '@core/services/notification-toast.service';

import { ReviewCommissionPage } from './review-commission-page';
import {
  MEMBER,
  OVERDUE_INVITATION,
  PENDING_INVITATION,
  REMOVED_MEMBER,
} from './review-commission.fixtures';
import type { MembershipDto } from './review-commission.models';

const MEMBERS_URL = '/api/v1/review-commission/members';
const CANDIDATES_URL = '/api/v1/review-commission/candidates';
const INVITATIONS_URL = '/api/v1/review-commission/invitations';
const REMOVE_URL = `${MEMBERS_URL}/${MEMBER.id}/remove`;

const ALL = [REMOVED_MEMBER, OVERDUE_INVITATION, MEMBER, PENDING_INVITATION];
const CANDIDATE = { personId: 70, fullName: 'Noé Vega', scoutGroup: 'San Andrés' };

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

describe('ReviewCommissionPage', () => {
  let fixture: ComponentFixture<ReviewCommissionPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeAll(polyfillDialog);

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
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

  async function render(role: string): Promise<void> {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'marta',
      email: 'marta@example.test',
      roles: [role],
      displayName: 'marta',
    });
    fixture = TestBed.createComponent(ReviewCommissionPage);
    root = fixture.nativeElement as HTMLElement;
    await settle();
  }

  async function flushMembers(members: readonly MembershipDto[]): Promise<void> {
    http.expectOne({ method: 'GET', url: MEMBERS_URL }).flush(members);
    await settle();
  }

  async function flushCandidates(): Promise<void> {
    http.expectOne(CANDIDATES_URL).flush([CANDIDATE]);
    await settle();
  }

  async function openAsManager(members: readonly MembershipDto[] = ALL): Promise<void> {
    await render('DISTRICT_TRAINING_MANAGER');
    await flushMembers(members);
    await flushCandidates();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function rows(section: string): HTMLElement[] {
    return Array.from(byTestId(section)!.querySelectorAll('[data-testid="data-table-row"]'));
  }

  function statuses(): (string | null)[] {
    return Array.from(
      byTestId('commission-invitations')!.querySelectorAll('[data-testid="status-badge"]'),
    ).map((badge) => badge.getAttribute('data-status'));
  }

  async function click(testId: string): Promise<void> {
    byTestId(testId)!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
  }

  function openDialog(): HTMLDialogElement | null {
    return root.querySelector('dialog[open]');
  }

  function toastKinds(): string[] {
    return TestBed.inject(NotificationToastService)
      .toasts()
      .map(({ kind }) => kind);
  }

  async function chooseCandidate(): Promise<void> {
    root.querySelector('[role="combobox"]')!.dispatchEvent(new Event('focus'));
    await settle();
    root.querySelector<HTMLElement>('[role="option"]')!.click();
    await settle();
  }

  describe('consulta', () => {
    it('separa a los miembros de las invitaciones, con las pendientes primero', async () => {
      await openAsManager();

      expect(rows('commission-members')).toHaveLength(1);
      expect(rows('commission-members')[0]!.textContent).toContain(MEMBER.person.fullName);
      expect(rows('commission-invitations')).toHaveLength(3);
      expect(statuses()[0]).toBe('PENDING');
    });

    it('muestra vencida la invitación cuyo plazo terminó aunque la API la dé por pendiente', async () => {
      await openAsManager([OVERDUE_INVITATION]);

      expect(statuses()).toEqual(['EXPIRED']);
    });

    it('la invitación cancelada tiene su propio estado, distinto del vínculo de asesoría', async () => {
      await openAsManager([{ ...PENDING_INVITATION, status: 'CANCELLED' }]);

      expect(statuses()).toEqual(['INVITATION_CANCELLED']);
    });

    it('muestra quién dio de baja y el motivo', async () => {
      await openAsManager([REMOVED_MEMBER]);

      const text = rows('commission-invitations')[0]!.textContent;
      expect(text).toContain('Marta Ríos');
      expect(text).toContain('Cambio de distrito');
    });

    it('el Coordinador de Adultos en el Escultismo consulta sin poder invitar ni dar de baja', async () => {
      await render('ADULT_RESOURCES_COORDINATOR');
      await flushMembers(ALL);

      expect(rows('commission-members')).toHaveLength(1);
      expect(byTestId('member-invite')).toBeNull();
      expect(byTestId('remove-member')).toBeNull();
      http.expectNone(CANDIDATES_URL);
    });

    it('si la carga falla lo informa y permite reintentar', async () => {
      await render('ADULT_RESOURCES_COORDINATOR');
      http.expectOne(MEMBERS_URL).flush(null, { status: 500, statusText: 'Server Error' });
      await settle();
      expect(byTestId('state-card')!.getAttribute('data-variant')).toBe('danger');

      await click('commission-retry');
      await flushMembers(ALL);

      expect(rows('commission-members')).toHaveLength(1);
    });
  });

  describe('invitar', () => {
    it('confirma, envía la invitación y actualiza las listas', async () => {
      await openAsManager([]);
      await chooseCandidate();
      expect(byTestId('invite-confirm-name')!.textContent).toContain(CANDIDATE.fullName);
      http.expectNone(INVITATIONS_URL);

      await click('invite-confirm');
      const request = http.expectOne({ method: 'POST', url: INVITATIONS_URL });
      expect(request.request.body).toEqual({ personId: CANDIDATE.personId });
      request.flush(PENDING_INVITATION, { status: 201, statusText: 'Created' });
      await settle();
      await flushMembers([PENDING_INVITATION]);
      await flushCandidates();

      expect(openDialog()).toBeNull();
      expect(toastKinds()).toEqual(['success']);
      expect(statuses()).toEqual(['PENDING']);
    });

    it.each([400, 409])('si la API responde %i avisa y vuelve a cargar', async (status) => {
      await openAsManager([]);
      await chooseCandidate();
      await click('invite-confirm');

      http
        .expectOne(INVITATIONS_URL)
        .flush({ detail: 'No se puede invitar.' }, { status, statusText: 'Rejected' });
      await settle();
      await flushMembers([PENDING_INVITATION]);
      await flushCandidates();

      expect(openDialog()).toBeNull();
      expect(toastKinds()).toEqual(['error']);
    });

    it('ante un fallo pasajero conserva el diálogo para reintentar', async () => {
      await openAsManager([]);
      await chooseCandidate();
      await click('invite-confirm');

      http.expectOne(INVITATIONS_URL).flush(null, { status: 503, statusText: 'Unavailable' });
      await settle();

      expect(openDialog()).not.toBeNull();
      expect(byTestId('invite-error')).not.toBeNull();
    });
  });

  describe('dar de baja', () => {
    async function writeReason(reason: string): Promise<void> {
      const field = openDialog()!.querySelector('textarea')!;
      field.value = reason;
      field.dispatchEvent(new Event('input'));
      await settle();
    }

    it('envía el motivo y actualiza la lista', async () => {
      await openAsManager();
      await click('remove-member');
      expect(openDialog()!.textContent).toContain(MEMBER.person.fullName);
      await writeReason(' Cambio de distrito ');

      await click('reason-dialog-confirm');
      const request = http.expectOne({ method: 'POST', url: REMOVE_URL });
      expect(request.request.body).toEqual({ reason: 'Cambio de distrito' });
      request.flush({ ...MEMBER, status: 'REMOVED' });
      await settle();
      await flushMembers([REMOVED_MEMBER]);
      await flushCandidates();

      expect(openDialog()).toBeNull();
      expect(toastKinds()).toEqual(['success']);
      expect(rows('commission-members')).toHaveLength(0);
    });

    it('permite dar de baja sin motivo y no lo envía', async () => {
      await openAsManager();
      await click('remove-member');

      await click('reason-dialog-confirm');

      const request = http.expectOne(REMOVE_URL);
      expect(request.request.body).toEqual({});
      request.flush({ ...MEMBER, status: 'REMOVED' });
      await settle();
      await flushMembers([]);
      await flushCandidates();
    });

    it('si ya no era miembro avisa y vuelve a cargar', async () => {
      await openAsManager();
      await click('remove-member');
      await click('reason-dialog-confirm');

      http
        .expectOne(REMOVE_URL)
        .flush({ detail: 'Ya no es miembro.' }, { status: 409, statusText: 'Conflict' });
      await settle();
      await flushMembers([]);
      await flushCandidates();

      expect(openDialog()).toBeNull();
      expect(toastKinds()).toEqual(['error']);
    });

    it('ante un fallo pasajero conserva el diálogo y el motivo', async () => {
      await openAsManager();
      await click('remove-member');
      await writeReason('Viaje');
      await click('reason-dialog-confirm');

      http.expectOne(REMOVE_URL).flush(null, { status: 503, statusText: 'Unavailable' });
      await settle();

      expect(byTestId('remove-error')).not.toBeNull();
      expect(openDialog()!.querySelector('textarea')!.value).toBe('Viaje');
    });
  });
});
