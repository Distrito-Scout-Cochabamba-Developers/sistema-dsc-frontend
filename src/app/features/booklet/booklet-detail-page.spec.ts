import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  BOOKLET_DETAIL,
  CLOSED_CONFIRMED_BOOKLET_DETAIL,
  CLOSED_NOT_APPROVED_BOOKLET_DETAIL,
  NEW_BOOKLET,
} from './booklet.fixtures';
import type { BookletDetailDto } from './booklet.models';
import { BookletDetailPage } from './booklet-detail-page';

describe('BookletDetailPage', () => {
  let fixture: ComponentFixture<BookletDetailPage>;
  let http: HttpTestingController;
  let root: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(BookletDetailPage);
    fixture.componentRef.setInput('id', '5');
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

  async function load(detail: BookletDetailDto = BOOKLET_DETAIL, id = 5): Promise<void> {
    await settle();
    http.expectOne({ method: 'GET', url: `/api/v1/booklets/${id}/detail` }).flush(detail);
    await settle();
  }

  function byTestId(testId: string, within: Element = root): HTMLElement | null {
    return within.querySelector(`[data-testid="${testId}"]`);
  }

  it('muestra la carga y luego avance, fechas clave, envíos descargables, asesorías, asignaciones de revisor y el espacio para acciones de cabecera', async () => {
    await settle();
    expect(byTestId('skeleton')).not.toBeNull();

    http.expectOne({ method: 'GET', url: '/api/v1/booklets/5/detail' }).flush(BOOKLET_DETAIL);
    await settle();

    expect(byTestId('skeleton')).toBeNull();
    expect(byTestId('detail-back')?.getAttribute('href')).toBe('/formacion/seguimiento');
    expect(byTestId('booklet-detail-actions')).not.toBeNull();
    expect(byTestId('booklet-closure')).toBeNull();

    // Avance de envíos (app-submission-stepper)
    expect(root.querySelectorAll('[data-testid="submission-step"]')).toHaveLength(3);

    // Fechas clave (app-booklet-key-dates)
    expect(byTestId('key-dates')).not.toBeNull();

    // Envíos con versiones y observaciones (app-submission-history)
    const submissions = root.querySelectorAll('[data-testid="submission-card"]');
    expect(submissions).toHaveLength(2);
    expect(root.querySelectorAll('[data-testid="file-observation"]').length).toBeGreaterThan(0);

    // Descarga de archivo
    const saved: string[] = [];
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      saved.push(this.download);
    });
    root.querySelector<HTMLButtonElement>('[data-testid="file-download"] button')!.click();
    await settle();
    http
      .expectOne({ method: 'GET', url: '/api/v1/files/503' })
      .flush(new Blob(['pdf'], { type: 'application/pdf' }));
    await settle();
    expect(saved).toEqual(['segundo.pdf']);
    clickSpy.mockRestore();
    createUrl.mockRestore();
    revokeUrl.mockRestore();

    // Vínculos de asesoría con app-audit-timeline
    const advisoriesSection = byTestId('detail-advisories')!;
    expect(advisoriesSection).not.toBeNull();
    expect(
      advisoriesSection.querySelectorAll('[data-testid="audit-timeline-item"]').length,
    ).toBeGreaterThanOrEqual(5);
    expect(advisoriesSection.textContent).toContain('Cambio de disponibilidad');

    // Asignaciones de revisor con app-audit-timeline
    const assignmentsSection = byTestId('detail-review-assignments')!;
    expect(assignmentsSection).not.toBeNull();
    expect(
      assignmentsSection.querySelectorAll('[data-testid="audit-timeline-item"]'),
    ).toHaveLength(4);
    expect(assignmentsSection.textContent).toContain('Jorge Salazar');
    expect(assignmentsSection.textContent).toContain('Rita Paz');
    expect(assignmentsSection.textContent).toContain('Revisor sin disponibilidad');
    expect(assignmentsSection.textContent).toContain('Sistema');
  });

  it('muestra las reglas de plazos antes del primer envío y el estado vacío en envíos y asignaciones', async () => {
    await load({
      booklet: NEW_BOOKLET,
      submissions: [],
      advisories: [],
      reviewAssignments: [],
    });

    expect(byTestId('deadline-rules')).not.toBeNull();
    expect(byTestId('key-dates')).toBeNull();
    expect(
      byTestId('detail-review-assignments')?.querySelector('[data-testid="empty-state"]'),
    ).not.toBeNull();
  });

  it('muestra el cierre cuando el cuadernillo fue marcado como no aprobado con motivo o con nivel confirmado', async () => {
    await load(CLOSED_NOT_APPROVED_BOOKLET_DETAIL);

    const closure = byTestId('booklet-closure')!;
    expect(closure).not.toBeNull();
    expect(closure.getAttribute('data-closure-status')).toBe('NOT_APPROVED');
    expect(closure.textContent).toContain('Carlos Méndez');
    expect(byTestId('booklet-closure-reason', closure)?.textContent).toContain(
      'Venció el plazo máximo sin concluir la práctica supervisada.',
    );

    fixture.componentRef.setInput('id', '6');
    await load(CLOSED_CONFIRMED_BOOKLET_DETAIL, 6);

    const confirmedClosure = byTestId('booklet-closure')!;
    expect(confirmedClosure).not.toBeNull();
    expect(confirmedClosure.getAttribute('data-closure-status')).toBe('LEVEL_CONFIRMED');
    expect(byTestId('booklet-closure-reason', confirmedClosure)).toBeNull();
  });

  it('muestra el cotejo de módulos en un tercer envío cuando está presente', async () => {
    await load({
      ...BOOKLET_DETAIL,
      submissions: [
        {
          ...BOOKLET_DETAIL.submissions[0]!,
          id: 350,
          number: 3,
          version: 1,
          moduleCheck: {
            asOf: '2027-06-01',
            levelCode: 'IM I-II',
            requirement: { minMandatory: 2, total: 3 },
            modules: [
              {
                moduleId: 10,
                name: 'Método Scout',
                kind: 'MANDATORY',
                approvalDate: '2026-05-10',
              },
              {
                moduleId: 11,
                name: 'Campismo',
                kind: 'VOLUNTARY',
                approvalDate: '2026-06-15',
              },
            ],
            mandatoryCount: 1,
            totalCount: 2,
            meetsRequirement: false,
          },
        },
      ],
    });

    const moduleCheck = byTestId('submission-module-check');
    expect(moduleCheck).not.toBeNull();
    expect(moduleCheck?.textContent).toContain('Método Scout');
    expect(moduleCheck?.textContent).toContain('Campismo');
  });

  it('trata identificador inválido, 404, 403 y 500 reintentable', async () => {
    fixture.componentRef.setInput('id', 'invalido');
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('detail-retry')).toBeNull();

    fixture.componentRef.setInput('id', '99');
    await settle();
    http
      .expectOne('/api/v1/booklets/99/detail')
      .flush({ type: 'urn:dsc:booklet:not-found' }, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('state-card-cta')?.getAttribute('href')).toBe('/formacion/seguimiento');

    fixture.componentRef.setInput('id', '100');
    await settle();
    http
      .expectOne('/api/v1/booklets/100/detail')
      .flush({ type: 'urn:dsc:authorization:forbidden' }, { status: 403, statusText: 'Forbidden' });
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('info');
    expect(byTestId('detail-retry')).toBeNull();

    fixture.componentRef.setInput('id', '5');
    await settle();
    http
      .expectOne('/api/v1/booklets/5/detail')
      .flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(byTestId('state-card')?.getAttribute('data-variant')).toBe('danger');
    byTestId('detail-retry')!.querySelector<HTMLButtonElement>('button')!.click();
    await settle();
    http.expectOne('/api/v1/booklets/5/detail').flush(BOOKLET_DETAIL);
    await settle();
    expect(byTestId('key-dates')).not.toBeNull();
  });
});
