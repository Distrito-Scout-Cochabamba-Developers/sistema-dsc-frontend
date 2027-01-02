import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthSessionService } from '@core/services/auth-session.service';

import { LeaderSearchPage } from './leader-search-page';
import type { LeaderSearchResultDto } from './training-history.models';

const SEARCH_URL = '/api/v1/training-history/leaders';

const RESULTS: readonly LeaderSearchResultDto[] = [
  { personId: 42, fullName: 'Ana Rojas', ci: '6543210', groupName: 'Grupo 5 San Andrés' },
  { personId: 7, fullName: 'Luis Paz', ci: '6549876', groupName: null },
];

describe('LeaderSearchPage', () => {
  let fixture: ComponentFixture<LeaderSearchPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [LeaderSearchPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(LeaderSearchPage);
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  function combobox(): HTMLInputElement {
    return root.querySelector<HTMLInputElement>('[role="combobox"]')!;
  }

  function options(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[role="option"]'));
  }

  async function search(text: string): Promise<void> {
    combobox().value = text;
    combobox().dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    TestBed.tick();
    await settle();
  }

  async function settle(): Promise<void> {
    await vi.runAllTimersAsync();
    fixture.detectChanges();
  }

  it('busca dirigentes por el texto escrito y los ofrece con su grupo', async () => {
    await search('6543');

    const request = http.expectOne((req) => req.url === SEARCH_URL);
    expect(request.request.params.get('search')).toBe('6543');
    request.flush(RESULTS);
    await settle();

    expect(options()).toHaveLength(2);
    expect(options()[0]!.textContent).toContain('Grupo 5 San Andrés');
  });

  it('no consulta la API con menos de 3 caracteres', async () => {
    await search('65');

    http.expectNone((req) => req.url === SEARCH_URL);
    expect(options()).toHaveLength(0);
  });

  it('al elegir un dirigente abre su historial formativo', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await search('6543');
    http.expectOne((req) => req.url === SEARCH_URL).flush(RESULTS);
    await settle();

    options()[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(navigate).toHaveBeenCalledWith(['/formacion/dirigentes', 42, 'historial']);
  });

  it('si la búsqueda falla muestra el error', async () => {
    await search('6543');
    http
      .expectOne((req) => req.url === SEARCH_URL)
      .flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(root.querySelector('[role="alert"]')).not.toBeNull();
  });

  it.each([
    ['DISTRICT_TRAINING_MANAGER', true],
    ['ADULT_RESOURCES_COORDINATOR', true],
    ['DISTRICT_SECRETARY', false],
  ])('a %s le ofrece registrar un nivel: %s', (role, offered) => {
    TestBed.inject(AuthSessionService).applyAuthenticatedProfile({
      id: 1,
      personId: 7,
      username: 'luis.paz',
      email: 'luis.paz@example.test',
      roles: [role],
      displayName: 'luis.paz',
    });
    fixture.detectChanges();

    const link = root.querySelector('[data-testid="register-level-link"]');
    expect(link?.getAttribute('href') ?? null).toBe(
      offered ? '/formacion/dirigentes/registrar-nivel' : null,
    );
  });
});
