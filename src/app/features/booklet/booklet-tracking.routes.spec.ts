import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { BOOKLET_SUPERVISION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';

import { BookletDetailPage } from './booklet-detail-page';
import { BookletTrackingPage } from './booklet-tracking-page';
import { BOOKLET_TRACKING_ROUTES } from './booklet.routes';

describe('BOOKLET_TRACKING_ROUTES', () => {
  async function open(url: string, roles: string[]): Promise<unknown> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            {
              path: 'formacion/seguimiento',
              canActivate: [authGuard, roleGuard(...BOOKLET_SUPERVISION_ROLES)],
              children: BOOKLET_TRACKING_ROUTES,
            },
            { path: '**', redirectTo: '' },
          ],
          withComponentInputBinding(),
        ),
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
    'el rol %s accede al panel de seguimiento y al detalle del cuadernillo',
    async (role) => {
      expect(await open('/formacion/seguimiento', [role])).toBeInstanceOf(BookletTrackingPage);
    },
  );

  it.each(['DISTRICT_TRAINING_MANAGER', 'ADULT_RESOURCES_COORDINATOR'])(
    'el rol %s accede al detalle /formacion/seguimiento/:id',
    async (role) => {
      expect(await open('/formacion/seguimiento/5', [role])).toBeInstanceOf(BookletDetailPage);
    },
  );

  it.each(['ADMIN', 'DISTRICT_SECRETARY', 'BRANCH_COMMISSIONER'])(
    'el rol %s no puede abrir el panel ni el detalle de seguimiento',
    async (role) => {
      expect(await open('/formacion/seguimiento', [role])).not.toBeInstanceOf(BookletTrackingPage);
    },
  );

  it('un dirigente sin roles de supervisión es rechazado en el detalle', async () => {
    expect(await open('/formacion/seguimiento/5', [])).not.toBeInstanceOf(BookletDetailPage);
  });
});
