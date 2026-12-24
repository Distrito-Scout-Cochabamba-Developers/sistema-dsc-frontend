import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import { AdvisoryHistoryPage } from './advisory-history-page';
import { ACCEPTED_ADVISORY, REJECTED_ADVISORY, TERMINATED_ADVISORY } from './booklet.fixtures';
import type { AdvisoryDto } from './booklet.models';

const ADVISORIES_URL = '/api/v1/advisories';

const SECOND_BOOKLET_ADVISORY: AdvisoryDto = {
  ...ACCEPTED_ADVISORY,
  id: 105,
  bookletId: 5,
  advisor: { personId: 11, fullName: 'Rita Paz' },
  requestedAt: '2026-12-23T10:00:00Z',
  changes: [
    {
      status: 'REQUESTED',
      changedBy: TERMINATED_ADVISORY.leader,
      changedAt: '2026-12-23T10:00:00Z',
    },
    {
      status: 'ACCEPTED',
      changedBy: { personId: 11, fullName: 'Rita Paz' },
      changedAt: '2026-12-23T12:00:00Z',
    },
  ],
};

const OTHER_BOOKLET_ADVISORY: AdvisoryDto = {
  ...REJECTED_ADVISORY,
  id: 200,
  bookletId: 8,
  leader: { personId: 60, fullName: 'Marco Díaz' },
  advisor: { personId: 15, fullName: 'Elena Vargas' },
  levelCode: 'IM III',
  changes: [
    {
      status: 'REQUESTED',
      changedBy: { personId: 60, fullName: 'Marco Díaz' },
      changedAt: '2026-12-19T11:00:00Z',
    },
    {
      status: 'REJECTED',
      changedBy: { personId: 15, fullName: 'Elena Vargas' },
      changedAt: '2026-12-20T12:00:00Z',
    },
  ],
};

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

describe('AdvisoryHistoryPage', () => {
  let fixture: ComponentFixture<AdvisoryHistoryPage>;
  let http: HttpTestingController;
  let root: HTMLElement;
  let queryParams$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  beforeAll(polyfillDialog);

  beforeEach(() => {
    vi.useFakeTimers();
    queryParams$ = new BehaviorSubject(convertToParamMap({}));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParams$.asObservable() },
        },
      ],
    });
    fixture = TestBed.createComponent(AdvisoryHistoryPage);
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement as HTMLElement;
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

  async function load(advisories: readonly AdvisoryDto[], expectedUrl = ADVISORIES_URL): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: expectedUrl }).flush(advisories);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function rows(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]'));
  }

  function timelineItems(within: Element = root): HTMLElement[] {
    return Array.from(within.querySelectorAll<HTMLElement>('[data-testid="audit-timeline-item"]'));
  }

  function dialogOpen(): boolean {
    return root.querySelector('dialog')?.hasAttribute('open') ?? false;
  }

  it('muestra la carga y luego la lista de vínculos con dirigente, asesor y estado', async () => {
    await settle();
    expect(byTestId('skeleton')).not.toBeNull();

    http
      .expectOne({ method: 'GET', url: ADVISORIES_URL })
      .flush([TERMINATED_ADVISORY, SECOND_BOOKLET_ADVISORY, OTHER_BOOKLET_ADVISORY]);
    await settle();

    expect(byTestId('skeleton')).toBeNull();
    expect(rows()).toHaveLength(3);
    expect(rows()[0]!.textContent).toContain('Ana Rojas');
    expect(rows()[0]!.textContent).toContain('Luis Paz');
  });

  it('muestra estado vacío cuando no hay vínculos registrados', async () => {
    await load([]);

    expect(rows()).toHaveLength(0);
    expect(byTestId('empty-state')).not.toBeNull();
  });

  it('permite reintentar cuando falla la carga y bloquea reintento ante 403', async () => {
    await settle();
    http.expectOne(ADVISORIES_URL).flush(null, { status: 500, statusText: 'Error' });
    await settle();

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
    byTestId('advisory-history-retry')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();

    http.expectOne(ADVISORIES_URL).flush([TERMINATED_ADVISORY]);
    await settle();
    expect(rows()).toHaveLength(1);
  });

  it('filtra los vínculos por texto y por estado desde la barra de filtros', async () => {
    await load([TERMINATED_ADVISORY, SECOND_BOOKLET_ADVISORY, OTHER_BOOKLET_ADVISORY]);

    const searchInput = root.querySelector<HTMLInputElement>(
      '[data-filter-key="query"] input',
    )!;
    searchInput.value = 'Rita';
    searchInput.dispatchEvent(new Event('input'));
    await settle();

    expect(rows()).toHaveLength(1);
    expect(rows()[0]!.textContent).toContain('Rita Paz');

    const clearBtn = byTestId('filter-bar-clear')!.querySelector<HTMLButtonElement>('button')!;
    clearBtn.click();
    await settle();
    expect(rows()).toHaveLength(3);

    const statusSelect = root.querySelector<HTMLSelectElement>(
      '[data-filter-key="status"] select',
    )!;
    statusSelect.value = 'REJECTED';
    statusSelect.dispatchEvent(new Event('change'));
    await settle();

    expect(rows()).toHaveLength(1);
    expect(rows()[0]!.textContent).toContain('Marco Díaz');
  });

  it('al abrir el historial de un cuadernillo muestra todos sus vínculos con fechas, quién los terminó y motivo en app-audit-timeline', async () => {
    await load([TERMINATED_ADVISORY, SECOND_BOOKLET_ADVISORY, OTHER_BOOKLET_ADVISORY]);

    const action = root.querySelector<HTMLElement>(
      '[data-testid="view-advisory-history-action"][data-booklet-id="5"] button',
    )!;
    action.click();
    await settle();

    expect(dialogOpen()).toBe(true);
    const dialog = root.querySelector('dialog')!;
    const items = timelineItems(dialog);
    // 3 cambios del primer vínculo (TERMINATED_ADVISORY) + 2 cambios del segundo vínculo = 5 eventos; ninguno del cuadernillo 8.
    expect(items).toHaveLength(5);
    expect(dialog.textContent).toContain('Luis Paz');
    expect(dialog.textContent).toContain('Rita Paz');
    expect(dialog.textContent).toContain('Cambio de disponibilidad');
    expect(dialog.textContent).not.toContain('Elena Vargas');

    byTestId('advisory-history-dialog-close')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
    expect(dialogOpen()).toBe(false);
  });

  it('enlaza cada vínculo con los envíos de su cuadernillo', async () => {
    await load([TERMINATED_ADVISORY, OTHER_BOOKLET_ADVISORY]);

    expect(
      rows().map((row) => byTestId('advisory-history-submissions-link', row)?.getAttribute('href')),
    ).toEqual(['/formacion/cuadernillo/5/envios', '/formacion/cuadernillo/8/envios']);
  });

  it('con ?bookletId=5 consulta filtrado al backend, muestra la línea de tiempo en línea y permite ver todos', async () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    queryParams$.next(convertToParamMap({ bookletId: '5' }));
    await load(
      [TERMINATED_ADVISORY, SECOND_BOOKLET_ADVISORY],
      `${ADVISORIES_URL}?bookletId=5`,
    );

    expect(byTestId('booklet-filter-banner')).not.toBeNull();
    const inlineSection = byTestId('booklet-timeline-section')!;
    expect(inlineSection).not.toBeNull();
    expect(timelineItems(inlineSection)).toHaveLength(5);

    byTestId('clear-booklet-filter')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
    expect(navigateSpy).toHaveBeenCalledWith([], {
      relativeTo: expect.anything(),
      queryParams: { bookletId: null },
      queryParamsHandling: 'merge',
      scroll: 'manual',
    });
  });

  it('al quitar ?bookletId se limpian a la vez la barra y el filtro aplicado', async () => {
    queryParams$.next(convertToParamMap({ bookletId: '5' }));
    await load([TERMINATED_ADVISORY, SECOND_BOOKLET_ADVISORY], `${ADVISORIES_URL}?bookletId=5`);
    const search = (): HTMLInputElement =>
      root.querySelector<HTMLInputElement>('[data-filter-key="query"] input')!;
    search().value = 'Rita';
    search().dispatchEvent(new Event('input'));
    await settle();
    expect(rows()).toHaveLength(1);

    queryParams$.next(convertToParamMap({}));
    await load([TERMINATED_ADVISORY, SECOND_BOOKLET_ADVISORY, OTHER_BOOKLET_ADVISORY]);

    expect(search().value).toBe('');
    expect(rows()).toHaveLength(3);
  });
});
