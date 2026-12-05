import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
  let fixture: ComponentFixture<SkeletonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SkeletonComponent],
    }).compileComponents();
  });

  function render(inputs: Record<string, unknown> = {}): HTMLElement {
    fixture = TestBed.createComponent(SkeletonComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const lines = (root: HTMLElement) => root.querySelectorAll('[data-testid="skeleton-line"]');

  it('pinta tres líneas por defecto', () => {
    expect(lines(render()).length).toBe(3);
  });

  it('pinta tantas líneas como indique lines', () => {
    expect(lines(render({ lines: 5 })).length).toBe(5);
  });

  it('con lines menor que 1 pinta una sola línea', () => {
    expect(lines(render({ lines: 0 })).length).toBe(1);
  });

  it('la última línea es más corta para imitar el final de un párrafo', () => {
    const all = Array.from(lines(render({ lines: 3 })));

    expect(all.at(-1)?.className).not.toBe(all.at(0)?.className);
  });

  it('se anuncia como contenido cargando y las líneas son decorativas', () => {
    const root = render({ label: 'Cargando sesiones' });
    const status = root.querySelector('[data-testid="skeleton"]');

    expect(status?.getAttribute('role')).toBe('status');
    expect(status?.getAttribute('aria-busy')).toBe('true');
    expect(status?.getAttribute('aria-label')).toBe('Cargando sesiones');
    for (const line of Array.from(lines(root))) {
      expect(line.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
