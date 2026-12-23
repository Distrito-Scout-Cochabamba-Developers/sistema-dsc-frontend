import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { authGuard } from '@core/guards/auth.guard';
import { roleGuard } from '@core/guards/role.guard';
import { LEVEL_CONFIRMATION_ROLES } from '@core/models/auth-roles';
import { AuthSessionService } from '@core/services/auth-session.service';

import { LEVEL_CONFIRMATIONS_ROUTES } from './booklet.routes';
import { LevelConfirmationsPage } from './level-confirmations-page';

describe('LEVEL_CONFIRMATIONS_ROUTES', () => {
  async function open(roles: string[]): Promise<unknown> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'formacion/confirmacion-niveles',
            canActivate: [authGuard, roleGuard(...LEVEL_CONFIRMATION_ROLES)],
            children: LEVEL_CONFIRMATIONS_ROUTES,
          },
          { path: '**', redirectTo: '' },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 1,
      username: 'responsable',
      email: 'responsable@example.test',
      roles,
      displayName: 'Responsable',
    });
    const harness = await RouterTestingHarness.create();
    return harness.navigateByUrl('/formacion/confirmacion-niveles');
  }

  it('el Responsable de Formación Distrital accede a /formacion/confirmacion-niveles', async () => {
    expect(await open(['DISTRICT_TRAINING_MANAGER'])).toBeInstanceOf(LevelConfirmationsPage);
  });

  it.each([
    'ADULT_RESOURCES_COORDINATOR',
    'ADMIN',
    'DISTRICT_SECRETARY',
    'DISTRICT_DIRECTOR',
    'BRANCH_COMMISSIONER',
  ])('el rol %s no puede abrir /formacion/confirmacion-niveles', async (role) => {
    expect(await open([role])).not.toBeInstanceOf(LevelConfirmationsPage);
  });

  it('un usuario sin roles no puede abrir /formacion/confirmacion-niveles', async () => {
    expect(await open([])).not.toBeInstanceOf(LevelConfirmationsPage);
  });
});
