import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';

import {
  TRACKING_ITEM_NO_ADVISOR,
  TRACKING_ITEM_REVIEW_OVERDUE,
  TRACKING_ITEM_ROVERS,
  TRACKING_OPTIONS,
  TRACKING_RESPONSE,
  keyDate,
} from './booklet.fixtures';
import type { BookletTrackingDto, TrackingItemDto } from './booklet.models';
import { BookletTrackingPage } from './booklet-tracking-page';

const TRACKING_URL = '/api/v1/booklets/tracking';

describe('BookletTrackingPage', () => {
  let fixture: ComponentFixture<BookletTrackingPage>;
  let http: HttpTestingController;
  let root: HTMLElement;
  let queryParams$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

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
    fixture = TestBed.createComponent(BookletTrackingPage);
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

  async function load(
    response: BookletTrackingDto = TRACKING_RESPONSE,
    expectedUrl = TRACKING_URL,
  ): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: expectedUrl }).flush(response);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  function rows(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="data-table-row"]'));
  }

  function selectOf(filterKey: string): HTMLSelectElement {
    return root.querySelector<HTMLSelectElement>(`[data-filter-key="${filterKey}"] select`)!;
  }

  it('muestra la carga y luego todos los cuadernillos con sus datos, días transcurridos y enlace al detalle', async () => {
    await settle();
    expect(byTestId('skeleton')).not.toBeNull();

    http.expectOne({ method: 'GET', url: TRACKING_URL }).flush(TRACKING_RESPONSE);
    await settle();

    expect(byTestId('skeleton')).toBeNull();
    expect(rows()).toHaveLength(3);

    const firstRow = rows()[0]!;
    expect(firstRow.textContent).toContain('Ana Rojas');
    expect(firstRow.textContent).toContain('IM I-II');
    expect(firstRow.textContent).toContain('Lobatos');
    expect(firstRow.textContent).toContain('La Salle');
    expect(firstRow.textContent).toContain('Luis Paz');
    expect(firstRow.textContent).toContain('Rita Paz');
    expect(byTestId('tracking-days-since-submission', firstRow)?.getAttribute('data-days')).toBe(
      '16',
    );
    expect(byTestId('tracking-days-since-submission', firstRow)?.textContent).toContain('16');
    expect(firstRow.querySelectorAll('[data-key-date]')).toHaveLength(1);
    expect(byTestId('tracking-detail-link', firstRow)?.getAttribute('href')).toBe(
      '/formacion/seguimiento/5',
    );

    const thirdRow = rows()[2]!;
    expect(thirdRow.textContent).toContain('Sofía Morales');
    expect(byTestId('tracking-days-since-submission', thirdRow)).toBeNull();
    expect(byTestId('tracking-detail-link', thirdRow)?.getAttribute('href')).toBe(
      '/formacion/seguimiento/9',
    );
  });

  it('muestra alertas visibles con texto accesible para revisión vencida, fecha clave vencida, sin revisor y sin asesor', async () => {
    await load();

    const firstAlerts = Array.from(
      rows()[0]!.querySelectorAll<HTMLElement>('[data-testid="tracking-alert"]'),
    );
    expect(firstAlerts.map((el) => el.getAttribute('data-alert'))).toEqual(['REVIEW_OVERDUE']);
    expect(firstAlerts[0]!.textContent?.trim().length).toBeGreaterThan(0);
    expect(firstAlerts[0]!.getAttribute('aria-label')).toBeTruthy();

    const secondAlerts = Array.from(
      rows()[1]!.querySelectorAll<HTMLElement>('[data-testid="tracking-alert"]'),
    );
    expect(secondAlerts.map((el) => el.getAttribute('data-alert'))).toEqual([
      'KEY_DATE_OVERDUE',
      'NO_REVIEWER',
    ]);

    const thirdAlerts = Array.from(
      rows()[2]!.querySelectorAll<HTMLElement>('[data-testid="tracking-alert"]'),
    );
    expect(thirdAlerts.map((el) => el.getAttribute('data-alert'))).toEqual(['NO_ADVISOR']);
  });

  it('describe la revisión vencida con el plazo configurado', async () => {
    await load({ ...TRACKING_RESPONSE, items: [TRACKING_ITEM_REVIEW_OVERDUE], reviewDays: 21 });

    const description = byTestId('tracking-alert')!.getAttribute('aria-label');
    expect(description).toContain('21');
    expect(description).not.toContain('14');
  });

  it('no pinta badges de alerta cuando el cuadernillo no tiene alertas y mantiene los filtros visibles al recargar', async () => {
    await load({
      items: [{ ...TRACKING_ITEM_REVIEW_OVERDUE, alerts: [] }],
      options: TRACKING_OPTIONS,
      reviewDays: 14,
    });

    expect(rows()[0]!.querySelectorAll('[data-testid="tracking-alert"]')).toHaveLength(0);

    queryParams$.next(convertToParamMap({ levelCode: 'IM III' }));
    await settle();

    expect(root.querySelector('form[role="search"]')).not.toBeNull();
    expect(byTestId('skeleton')).not.toBeNull();

    http
      .expectOne(`${TRACKING_URL}?levelCode=IM%20III`)
      .flush({ items: [TRACKING_ITEM_ROVERS], options: TRACKING_OPTIONS, reviewDays: 14 });
    await settle();

    expect(byTestId('skeleton')).toBeNull();
    expect(rows()).toHaveLength(1);
  });

  describe('próximo plazo', () => {
    const deadlinesOf = async (item: Partial<TrackingItemDto>): Promise<(string | null)[][]> => {
      await load({ items: [{ ...TRACKING_ITEM_ROVERS, ...item }], options: TRACKING_OPTIONS, reviewDays: 14 });
      return Array.from(root.querySelectorAll<HTMLElement>('[data-key-date]')).map((el) => [
        el.getAttribute('data-key-date'),
        byTestId('status-badge', el)?.getAttribute('data-status') ?? null,
      ]);
    };
    const keyDates = {
      startDate: '2026-11-15',
      cycleEnd: keyDate('2027-02-01', 'MET'),
      secondSubmission: keyDate('2027-02-10', 'OVERDUE'),
      thirdSubmission: keyDate('2027-11-15', 'UPCOMING'),
    };

    it('es el primero sin cumplir, con su estado', async () => {
      expect(await deadlinesOf({ keyDates, alerts: [] })).toEqual([['secondSubmission', 'OVERDUE']]);
    });

    it('no repite el estado si una alerta ya avisa del vencimiento', async () => {
      expect(await deadlinesOf({ keyDates, alerts: ['KEY_DATE_OVERDUE'] })).toEqual([
        ['secondSubmission', null],
      ]);
    });

    it('salta un envío hecho fuera de plazo y no marca un plazo lejano', async () => {
      const secondSubmission = keyDate('2027-02-10', 'MET', true);
      expect(await deadlinesOf({ keyDates: { ...keyDates, secondSubmission }, alerts: [] })).toEqual([
        ['thirdSubmission', null],
      ]);
    });

    it.each(['LEVEL_CONFIRMED', 'NOT_APPROVED'] as const)(
      'un cuadernillo cerrado (%s) no tiene plazos y muestra su estado',
      async (status) => {
        expect(await deadlinesOf({ keyDates, status, alerts: [] })).toEqual([]);
        expect(byTestId('tracking-nothing-due')).not.toBeNull();
        expect(
          byTestId('status-badge', byTestId('tracking-status')!)?.getAttribute('data-status'),
        ).toBe(status);
      },
    );
  });

  it('ante filtros inválidos en la carga inicial ofrece limpiarlos en vez de reintentar', async () => {
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    queryParams$.next(convertToParamMap({ branchCode: 'INVALID' }));
    await settle();
    http
      .expectOne(`${TRACKING_URL}?branchCode=INVALID`)
      .flush({ detail: 'La rama no es válida.' }, { status: 400, statusText: 'Bad Request' });
    await settle();

    expect(byTestId('state-card')).not.toBeNull();
    expect(byTestId('tracking-retry')).toBeNull();
    byTestId('tracking-clear-filters')!.querySelector<HTMLButtonElement>('button')!.click();
    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({ queryParams: expect.objectContaining({ branchCode: null }) }),
    );

    queryParams$.next(convertToParamMap({}));
    await load();
    expect(byTestId('state-card')).toBeNull();
    expect(rows()).toHaveLength(3);
  });

  it('lee filtros combinados de la URL, los envía al backend y sincroniza los cambios del filtro en la URL', async () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    queryParams$.next(convertToParamMap({ branchCode: 'ROVERS', alert: 'NO_REVIEWER' }));
    await load(
      { items: [TRACKING_ITEM_ROVERS], options: TRACKING_OPTIONS, reviewDays: 14 },
      `${TRACKING_URL}?branchCode=ROVERS&alert=NO_REVIEWER`,
    );

    expect(rows()).toHaveLength(1);
    expect(rows()[0]!.textContent).toContain('Marco Díaz');
    expect(selectOf('branchCode').value).toBe('ROVERS');
    expect(selectOf('alert').value).toBe('NO_REVIEWER');
    expect(Array.from(selectOf('scoutGroupId').options).map((o) => o.value)).toEqual([
      '',
      '10',
      '12',
    ]);
    expect(Array.from(selectOf('advisorPersonId').options).map((o) => o.value)).toEqual([
      '',
      '7',
      '15',
    ]);
    expect(Array.from(selectOf('reviewerPersonId').options).map((o) => o.value)).toEqual([
      '',
      '11',
    ]);

    selectOf('scoutGroupId').value = '12';
    selectOf('scoutGroupId').dispatchEvent(new Event('change'));
    await settle();

    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: {
          status: null,
          levelCode: null,
          branchCode: 'ROVERS',
          scoutGroupId: '12',
          advisorPersonId: null,
          reviewerPersonId: null,
          alert: 'NO_REVIEWER',
        },
      }),
    );

    byTestId('filter-bar-clear')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();

    expect(navigateSpy).toHaveBeenLastCalledWith(
      [],
      expect.objectContaining({
        queryParams: {
          status: null,
          levelCode: null,
          branchCode: null,
          scoutGroupId: null,
          advisorPersonId: null,
          reviewerPersonId: null,
          alert: null,
        },
      }),
    );
  });

  it('distingue el estado vacío inicial del estado sin resultados con filtros activos', async () => {
    await load({ items: [], options: { scoutGroups: [], advisors: [], reviewers: [] }, reviewDays: 14 });

    expect(byTestId('tracking-empty')).not.toBeNull();
    expect(byTestId('tracking-no-results')).toBeNull();

    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    queryParams$.next(convertToParamMap({ branchCode: 'ROVERS' }));
    await load({ items: [], options: TRACKING_OPTIONS, reviewDays: 14 }, `${TRACKING_URL}?branchCode=ROVERS`);

    expect(byTestId('tracking-empty')).toBeNull();
    const noResults = byTestId('tracking-no-results');
    expect(noResults).not.toBeNull();

    noResults!.querySelector<HTMLButtonElement>('[data-testid="empty-state-action"] button')!.click();
    await settle();
    expect(navigateSpy).toHaveBeenCalledWith(
      [],
      expect.objectContaining({
        queryParams: {
          status: null,
          levelCode: null,
          branchCode: null,
          scoutGroupId: null,
          advisorPersonId: null,
          reviewerPersonId: null,
          alert: null,
        },
      }),
    );
  });

  it('muestra error reintentable ante 500 y error informativo sin reintento ante 403', async () => {
    await settle();
    http.expectOne(TRACKING_URL).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
    byTestId('tracking-retry')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();

    http
      .expectOne(TRACKING_URL)
      .flush({ items: [TRACKING_ITEM_REVIEW_OVERDUE, TRACKING_ITEM_NO_ADVISOR], options: TRACKING_OPTIONS, reviewDays: 14 });
    await settle();
    expect(rows()).toHaveLength(2);

    queryParams$.next(convertToParamMap({ status: 'IN_PROGRESS' }));
    await settle();
    http
      .expectOne(`${TRACKING_URL}?status=IN_PROGRESS`)
      .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
    await settle();

    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('tracking-retry')).toBeNull();
  });
});
