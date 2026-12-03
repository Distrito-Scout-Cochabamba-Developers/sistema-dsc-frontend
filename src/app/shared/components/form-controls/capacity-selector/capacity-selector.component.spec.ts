import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CapacitySelectorComponent } from './capacity-selector.component';

describe('CapacitySelectorComponent', () => {
  let fixture: ComponentFixture<CapacitySelectorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CapacitySelectorComponent],
    }).compileComponents();
  });

  function setup(options?: {
    value?: number | null;
    disabled?: boolean;
    errorMessage?: string;
  }): HTMLElement {
    fixture = TestBed.createComponent(CapacitySelectorComponent);
    fixture.componentRef.setInput('idPrefix', 'session');
    if (options?.value !== undefined) {
      fixture.componentRef.setInput('value', options.value);
    }
    if (options?.disabled !== undefined) {
      fixture.componentRef.setInput('disabled', options.disabled);
    }
    if (options?.errorMessage !== undefined) {
      fixture.componentRef.setInput('errorMessage', options.errorMessage);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('inicia en "Sin cupo límite" cuando value es null y deshabilita el campo numérico', () => {
    const root = setup({ value: null });
    const toggle = root.querySelector<HTMLButtonElement>('button[role="switch"]')!;
    const input = root.querySelector<HTMLInputElement>('#session-capacity')!;

    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toContain('Sin cupo límite');
    expect(input.disabled).toBe(true);
    expect(fixture.componentInstance.value()).toBeNull();
  });

  it('permite desactivar "Sin cupo límite", ingresar un entero válido (>= 0) y volver a ilimitado', () => {
    const root = setup({ value: null });
    const emitted: (number | null)[] = [];
    const invalidStates: boolean[] = [];
    fixture.componentInstance.capacityChange.subscribe((val) => emitted.push(val));
    fixture.componentInstance.invalidChange.subscribe((invalid) => invalidStates.push(invalid));

    const toggle = root.querySelector<HTMLButtonElement>('button[role="switch"]')!;
    toggle.click();
    fixture.detectChanges();

    const input = root.querySelector<HTMLInputElement>('#session-capacity')!;
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(input.disabled).toBe(false);
    expect(invalidStates.at(-1)).toBe(true);

    input.value = '25';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe(25);
    expect(emitted.at(-1)).toBe(25);
    expect(invalidStates.at(-1)).toBe(false);

    input.value = '0';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBe(0);
    expect(emitted.at(-1)).toBe(0);
    expect(invalidStates.at(-1)).toBe(false);

    toggle.click();
    fixture.detectChanges();

    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(input.disabled).toBe(true);
    expect(fixture.componentInstance.value()).toBeNull();
    expect(emitted.at(-1)).toBeNull();
    expect(invalidStates.at(-1)).toBe(false);
  });

  it('rechaza valores negativos o decimales y muestra alerta de validación', () => {
    const root = setup({ value: 20 });
    const invalidStates: boolean[] = [];
    fixture.componentInstance.invalidChange.subscribe((invalid) => invalidStates.push(invalid));

    const input = root.querySelector<HTMLInputElement>('#session-capacity')!;
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('20');

    input.value = '-5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBeNull();
    expect(invalidStates.at(-1)).toBe(true);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('entero');

    input.value = '12.5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBeNull();
    expect(invalidStates.at(-1)).toBe(true);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('entero');
  });
});
