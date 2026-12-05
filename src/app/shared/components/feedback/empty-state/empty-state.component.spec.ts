import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EmptyStateComponent } from './empty-state.component';

describe('EmptyStateComponent', () => {
  let fixture: ComponentFixture<EmptyStateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EmptyStateComponent],
    }).compileComponents();
  });

  function render(inputs: Record<string, unknown>): HTMLElement {
    fixture = TestBed.createComponent(EmptyStateComponent);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  const byTestId = (root: HTMLElement, id: string) =>
    root.querySelector(`[data-testid="${id}"]`) as HTMLElement | null;

  it('muestra el título y el texto recibidos', () => {
    const root = render({ title: 'Sin sesiones', description: 'No tienes sesiones asignadas.' });

    expect(byTestId(root, 'empty-state-title')?.textContent?.trim()).toBe('Sin sesiones');
    expect(byTestId(root, 'empty-state-description')?.textContent?.trim()).toBe(
      'No tienes sesiones asignadas.',
    );
  });

  it('omite el texto cuando no se recibe description', () => {
    expect(byTestId(render({ title: 'X' }), 'empty-state-description')).toBeNull();
  });

  it('muestra el ícono elegido como decorativo (oculto a lectores de pantalla)', () => {
    const icon = byTestId(render({ title: 'X', icon: 'search' }), 'empty-state-icon');

    expect(icon?.dataset['icon']).toBe('search');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
  });

  it('usa un ícono por defecto cuando no se indica', () => {
    expect(byTestId(render({ title: 'X' }), 'empty-state-icon')?.dataset['icon']).toBe('inbox');
  });

  it('no muestra acción cuando no se recibe actionLabel', () => {
    expect(byTestId(render({ title: 'X' }), 'empty-state-action')).toBeNull();
  });

  it('con actionLabel muestra un botón que emite action al pulsarlo', () => {
    const root = render({ title: 'X', actionLabel: 'Reintentar' });
    let emitted = 0;
    fixture.componentInstance.action.subscribe(() => emitted++);

    const button = byTestId(root, 'empty-state-action')?.querySelector('button');
    expect(button?.textContent?.trim()).toBe('Reintentar');
    button?.click();

    expect(emitted).toBe(1);
  });
});
