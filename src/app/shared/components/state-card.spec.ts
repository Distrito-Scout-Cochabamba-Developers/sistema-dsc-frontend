import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { StateCard, type StateCardVariant } from './state-card';

describe('StateCard', () => {
  let fixture: ComponentFixture<StateCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StateCard],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  function render(inputs: Record<string, unknown>): HTMLElement {
    fixture = TestBed.createComponent(StateCard);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function card(root: HTMLElement): HTMLElement {
    return root.querySelector('[data-testid="state-card"]') as HTMLElement;
  }

  it('sin variant se comporta como error: variante danger y anuncio con role="alert"', () => {
    const root = render({ title: 'X' });

    expect(card(root).dataset['variant']).toBe('danger');
    expect(card(root).getAttribute('role')).toBe('alert');
  });

  it.each<StateCardVariant>(['info', 'success'])(
    'la variante %s se anuncia como estado no urgente (role="status")',
    (variant) => {
      const root = render({ title: 'X', variant });

      expect(card(root).dataset['variant']).toBe(variant);
      expect(card(root).getAttribute('role')).toBe('status');
    },
  );

  it('cada variante tiene un estilo visual distinto', () => {
    const classes = (['danger', 'info', 'success'] as const).map(
      (variant) => card(render({ title: 'X', variant })).className,
    );

    expect(new Set(classes).size).toBe(3);
  });

  it('muestra el título recibido', () => {
    const root = render({ title: 'Lista guardada', variant: 'success' });

    expect(root.querySelector('[data-testid="state-card-title"]')?.textContent?.trim()).toBe(
      'Lista guardada',
    );
  });

  it('muestra el CTA solo cuando recibe ctaLabel, apuntando a ctaLink', () => {
    expect(render({ title: 'X' }).querySelector('[data-testid="state-card-cta"]')).toBeNull();

    const cta = render({ title: 'X', ctaLabel: 'Volver', ctaLink: '/formacion' }).querySelector(
      '[data-testid="state-card-cta"]',
    );
    expect(cta?.getAttribute('href')).toBe('/formacion');
  });
});
