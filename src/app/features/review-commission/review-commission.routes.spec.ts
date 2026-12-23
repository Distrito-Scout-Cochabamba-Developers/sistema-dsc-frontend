import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AuthSessionService } from '@core/services/auth-session.service';

import { CommissionInvitationPage } from './commission-invitation-page';
import { ReviewCommissionPage } from './review-commission-page';
import { REVIEW_COMMISSION_ROUTES } from './review-commission.routes';

describe('REVIEW_COMMISSION_ROUTES', () => {
  async function open(url: string, roles: string[]): Promise<unknown> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'comision', children: REVIEW_COMMISSION_ROUTES }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'ana',
      email: 'ana@example.test',
      roles,
      displayName: 'ana',
    });
    const harness = await RouterTestingHarness.create();
    return harness.navigateByUrl(url);
  }

  it.each(['DISTRICT_TRAINING_MANAGER', 'ADULT_RESOURCES_COORDINATOR'])(
    'el rol %s ve la Comisión Revisora',
    async (role) => {
      expect(await open('/comision', [role])).toBeInstanceOf(ReviewCommissionPage);
    },
  );

  it('sin rol de supervisión no se ve la Comisión Revisora', async () => {
    expect(await open('/comision', ['ADMIN'])).not.toBeInstanceOf(ReviewCommissionPage);
  });

  it('el invitado sin rol ve su invitación', async () => {
    expect(await open('/comision/invitacion', [])).toBeInstanceOf(CommissionInvitationPage);
  });
});
