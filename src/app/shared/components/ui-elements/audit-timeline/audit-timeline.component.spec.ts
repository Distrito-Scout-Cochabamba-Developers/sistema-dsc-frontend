import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AuditTimelineComponent, AuditTimelineEvent } from './audit-timeline.component';

const OLDEST: AuditTimelineEvent = {
  id: 1,
  at: '2026-12-01T14:00:00Z',
  actor: 'María Rojas',
  action: 'Luis Choque',
  before: 'Ausente',
  after: 'Presente',
  reason: 'Firmó la planilla en papel',
};

const NEWEST: AuditTimelineEvent = {
  id: 2,
  at: '2026-12-05T13:20:00Z',
  actor: 'Carlos Vargas',
  action: 'Ana Quispe',
  before: 'Presente',
  after: 'Ausente',
};

const MIDDLE: AuditTimelineEvent = {
  id: 3,
  at: '2026-12-03T09:00:00Z',
  actor: 'María Rojas',
  action: 'Vínculo de asesoría creado',
};

describe('AuditTimelineComponent', () => {
  let fixture: ComponentFixture<AuditTimelineComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuditTimelineComponent],
    }).compileComponents();
  });

  function render(inputs: Record<string, unknown>): HTMLElement {
    fixture = TestBed.createComponent(AuditTimelineComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const items = (root: HTMLElement) =>
    Array.from(root.querySelectorAll<HTMLElement>('[data-testid="audit-timeline-item"]'));

  const itemOf = (root: HTMLElement, id: number) =>
    root.querySelector<HTMLElement>(`[data-testid="audit-timeline-item"][data-event-id="${id}"]`)!;

  const field = (item: HTMLElement, testId: string) =>
    item.querySelector<HTMLElement>(`[data-testid="${testId}"]`);

  it('muestra un elemento por evento, del más reciente al más antiguo', () => {
    const root = render({ events: [OLDEST, NEWEST, MIDDLE] });

    expect(items(root).map((item) => item.dataset['eventId'])).toEqual(['2', '3', '1']);
  });

  it('muestra quién, qué y cuándo en cada evento, con la fecha legible para máquinas', () => {
    const item = itemOf(render({ events: [OLDEST] }), 1);

    expect(field(item, 'audit-timeline-actor')?.textContent).toContain('María Rojas');
    expect(field(item, 'audit-timeline-action')?.textContent).toContain('Luis Choque');
    const time = field(item, 'audit-timeline-at');
    expect(time?.tagName).toBe('TIME');
    expect(time?.getAttribute('datetime')).toBe('2026-12-01T14:00:00.000Z');
    expect(time?.textContent).toContain('mar 01/12/26, 10:00');
  });

  it('muestra el valor anterior, el nuevo y el motivo cuando existen', () => {
    const item = itemOf(render({ events: [OLDEST] }), 1);

    expect(field(item, 'audit-timeline-before')?.textContent).toContain('Ausente');
    expect(field(item, 'audit-timeline-after')?.textContent).toContain('Presente');
    expect(field(item, 'audit-timeline-reason')?.textContent).toContain('Firmó la planilla en papel');
  });

  it('omite el motivo cuando no se registró', () => {
    const root = render({ events: [NEWEST, { ...OLDEST, reason: null }] });

    expect(field(itemOf(root, 2), 'audit-timeline-reason')).toBeNull();
    expect(field(itemOf(root, 1), 'audit-timeline-reason')).toBeNull();
  });

  it('omite el bloque antes/después cuando el evento no tiene valores', () => {
    const item = itemOf(render({ events: [MIDDLE] }), 3);

    expect(field(item, 'audit-timeline-change')).toBeNull();
  });

  it('muestra solo el lado del cambio que existe', () => {
    const item = itemOf(render({ events: [{ ...MIDDLE, after: 'Asesor: Ana Quispe' }] }), 3);

    expect(field(item, 'audit-timeline-before')).toBeNull();
    expect(field(item, 'audit-timeline-after')?.textContent).toContain('Asesor: Ana Quispe');
  });

  it('sin eventos muestra el estado vacío en lugar de la lista', () => {
    const root = render({ events: [] });

    expect(root.querySelector('[data-testid="empty-state"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="audit-timeline"]')).toBeNull();
  });

  it('el estado vacío usa el título y el texto que indica el padre', () => {
    const root = render({
      events: [],
      emptyTitle: 'Sin correcciones',
      emptyDescription: 'Esta sesión no tiene correcciones.',
    });

    expect(root.querySelector('[data-testid="empty-state-title"]')?.textContent).toContain('Sin correcciones');
    expect(root.querySelector('[data-testid="empty-state-description"]')?.textContent).toContain(
      'Esta sesión no tiene correcciones.',
    );
  });

  it('mientras carga muestra el skeleton y no el estado vacío ni la lista', () => {
    const root = render({ events: [], loading: true });

    expect(root.querySelector('[data-testid="skeleton"]')?.getAttribute('aria-busy')).toBe('true');
    expect(root.querySelector('[data-testid="empty-state"]')).toBeNull();
    expect(root.querySelector('[data-testid="audit-timeline"]')).toBeNull();
  });

  it('expone la lista con el nombre accesible indicado', () => {
    const list = render({ events: [OLDEST], label: 'Historial de correcciones' }).querySelector(
      '[data-testid="audit-timeline"]',
    );

    expect(list?.tagName).toBe('OL');
    expect(list?.getAttribute('aria-label')).toBe('Historial de correcciones');
  });
});
