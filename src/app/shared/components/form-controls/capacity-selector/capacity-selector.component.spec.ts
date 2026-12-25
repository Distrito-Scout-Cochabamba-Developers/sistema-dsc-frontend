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

  it('acepta enteros desde 0 y trata el campo vacío como sin límite', () => {
    const root = setup({ value: null });
    const emitted: (number | null)[] = [];
    const invalidStates: boolean[] = [];
    fixture.componentInstance.capacityChange.subscribe((val) => emitted.push(val));
    fixture.componentInstance.invalidChange.subscribe((invalid) => invalidStates.push(invalid));

    const input = root.querySelector<HTMLInputElement>('#session-capacity')!;
    expect(input.value).toBe('');
    for (const raw of ['25', '0', '']) {
      input.value = raw;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }

    expect(emitted).toEqual([25, 0, null]);
    expect(invalidStates).toEqual([false, false, false]);
    expect(fixture.componentInstance.value()).toBeNull();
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
    expect(input.getAttribute('aria-invalid')).toBe('true');

    input.value = '12.5';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(fixture.componentInstance.value()).toBeNull();
    expect(invalidStates.at(-1)).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });
});
