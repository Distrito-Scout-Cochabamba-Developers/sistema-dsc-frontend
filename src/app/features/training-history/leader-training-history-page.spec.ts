import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';
import { AUTH_TOKEN_STORAGE_KEY } from '@core/utils/auth-token.storage';

import { PriorModuleDialog } from './components/prior-module-dialog/prior-module-dialog';
import { LeaderTrainingHistoryPage } from './leader-training-history-page';
import type { PriorModuleRecordDto, TrainingHistoryDto } from './training-history.models';

const HISTORY_URL = '/api/v1/leaders/42/training-history';

const HISTORY: TrainingHistoryDto = {
  leader: { personId: 42, fullName: 'Ana Rojas', ci: '6543210' },
  asOf: '2026-12-05',
  levels: [],
  modules: [],
  taughtModules: [],
};

const MODULES_URL = '/api/v1/training-modules';

/** jsdom no implementa `showModal()` ni `close()`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & Record<string, unknown>;
  if (typeof proto.showModal !== 'function') {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
  }
  if (typeof proto.close !== 'function') {
    proto.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
}

const RECORD: PriorModuleRecordDto = {
  id: 9,
  personId: 42,
  moduleId: 18,
  approvalDate: '2023-02-01',
  origin: 'MANUAL_REGISTRATION',
  registeredBy: { personId: 7, fullName: 'Luis Paz' },
  registeredAt: '2026-12-05T14:20:00Z',
  certificateFileId: 301,
};

describe('LeaderTrainingHistoryPage', () => {
  let fixture: ComponentFixture<LeaderTrainingHistoryPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(() => {
    polyfillDialog();
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    globalThis.localStorage?.removeItem(AUTH_TOKEN_STORAGE_KEY);
    TestBed.configureTestingModule({
      imports: [LeaderTrainingHistoryPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function signIn(roles: string[]): void {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 7,
      username: 'luis.paz',
      email: 'luis.paz@example.test',
      roles,
      displayName: 'luis.paz',
    });
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function render(response: TrainingHistoryDto | { status: number; type: string }): Promise<void> {
    fixture = TestBed.createComponent(LeaderTrainingHistoryPage);
    fixture.componentRef.setInput('personId', '42');
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    TestBed.tick();
    const request = http.expectOne(HISTORY_URL);
    if ('leader' in response) {
      request.flush(response);
    } else {
      request.flush(response, { status: response.status, statusText: 'Error' });
    }
    await settle();
  }

  function byTestId(testId: string): HTMLElement | null {
    return root.querySelector(`[data-testid="${testId}"]`);
  }

  function dialog(): PriorModuleDialog | null {
    return fixture.debugElement.query(By.directive(PriorModuleDialog))?.componentInstance ?? null;
  }

  it('muestra el historial del dirigente de la ruta', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await render(HISTORY);

    expect(byTestId('history-leader')).not.toBeNull();
  });

  it('ofrece volver a la búsqueda de dirigentes', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await render(HISTORY);

    expect(byTestId('back-to-leader-search')?.getAttribute('href')).toBe('/formacion/dirigentes');
  });

  it('enlaza a los niveles vigentes y retirados del dirigente', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await render(HISTORY);

    expect(byTestId('leader-levels')?.getAttribute('href')).toBe(
      '/formacion/dirigentes/42/niveles',
    );
  });

  it('la Secretaría Distrital no puede registrar módulos previos', async () => {
    signIn(['DISTRICT_SECRETARY']);
    await render(HISTORY);

    expect(byTestId('register-prior-module')).toBeNull();
    expect(dialog()).toBeNull();
  });

  it('el Coordinador de Adultos en el Escultismo no puede registrar módulos previos', async () => {
    signIn(['ADULT_RESOURCES_COORDINATOR']);
    await render(HISTORY);

    expect(byTestId('register-prior-module')).toBeNull();
  });

  it('el Responsable de Formación Distrital abre el diálogo de módulo previo del dirigente', async () => {
    signIn(['DISTRICT_TRAINING_MANAGER']);
    await render(HISTORY);
    expect(dialog()?.open()).toBe(false);

    byTestId('register-prior-module')!.querySelector('button')!.click();
    await settle();

    expect(dialog()?.open()).toBe(true);
    expect(dialog()?.personId()).toBe(42);
    http.expectOne(MODULES_URL).flush([]);
  });

  it('tras registrar un módulo previo cierra el diálogo y recarga el historial', async () => {
    signIn(['DISTRICT_TRAINING_MANAGER']);
    await render(HISTORY);
    byTestId('register-prior-module')!.querySelector('button')!.click();
    await settle();
    http.expectOne(MODULES_URL).flush([]);

    dialog()!.registered.emit(RECORD);
    fixture.detectChanges();
    TestBed.tick();

    expect(dialog()?.open()).toBe(false);
    http.expectOne(HISTORY_URL).flush(HISTORY);
    await settle();
  });

  it('sin historial cargado no ofrece registrar módulos previos', async () => {
    signIn(['DISTRICT_TRAINING_MANAGER']);
    await render({ status: 404, type: 'urn:dsc:training-history:leader-not-found' });

    expect(byTestId('register-prior-module')).toBeNull();
  });
});
