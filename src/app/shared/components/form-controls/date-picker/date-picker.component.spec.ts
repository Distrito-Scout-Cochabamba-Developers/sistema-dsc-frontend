import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DatePickerComponent } from './date-picker.component';

describe('DatePickerComponent', () => {
  let fixture: ComponentFixture<DatePickerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DatePickerComponent],
    }).compileComponents();
  });

  function createComponent(options?: { value?: string; min?: string; disabled?: boolean }): HTMLElement {
    fixture = TestBed.createComponent(DatePickerComponent);
    fixture.componentRef.setInput('inputId', 'test-date');
    fixture.componentRef.setInput('label', 'Fecha');
    if (options?.value !== undefined) {
      fixture.componentRef.setInput('value', options.value);
    }
    if (options?.min !== undefined) {
      fixture.componentRef.setInput('min', options.min);
    }
    if (options?.disabled !== undefined) {
      fixture.componentRef.setInput('disabled', options.disabled);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra un único icono de calendario y oculta el indicador nativo duplicado', () => {
    const root = createComponent();
    const icons = root.querySelectorAll('svg');
    const input = root.querySelector<HTMLInputElement>('#test-date');
    const trigger = root.querySelector<HTMLButtonElement>('button[aria-label="Abrir selector de fecha"]');

    expect(icons.length).toBe(1);
    expect(trigger).not.toBeNull();
    expect(input).not.toBeNull();
    expect(input?.className).toContain('[&::-webkit-calendar-picker-indicator]:hidden');
  });

  it('abre el selector nativo y enfoca el input al pulsar el botón del calendario', () => {
    const root = createComponent();
    const input = root.querySelector<HTMLInputElement>('#test-date')!;
    const trigger = root.querySelector<HTMLButtonElement>('button[aria-label="Abrir selector de fecha"]')!;

    const focusSpy = vi.spyOn(input, 'focus');
    const showPickerMock = vi.fn();
    Object.defineProperty(input, 'showPicker', { value: showPickerMock, configurable: true });

    trigger.click();

    expect(focusSpy).toHaveBeenCalled();
    expect(showPickerMock).toHaveBeenCalledTimes(1);
  });

  it('deshabilita el botón de calendario cuando el control está deshabilitado', () => {
    const root = createComponent({ disabled: true });
    const trigger = root.querySelector<HTMLButtonElement>('button[aria-label="Abrir selector de fecha"]')!;
    const input = root.querySelector<HTMLInputElement>('#test-date')!;

    expect(trigger.disabled).toBe(true);
    expect(input.disabled).toBe(true);
  });

  it('emite dateChange y actualiza value sin duplicar eventos iguales', () => {
    const root = createComponent({ value: '2099-12-01' });
    const component = fixture.componentInstance;
    const emitted: string[] = [];
    component.dateChange.subscribe((val) => emitted.push(val));

    const input = root.querySelector<HTMLInputElement>('#test-date')!;
    input.value = '2099-12-05';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));

    expect(component.value()).toBe('2099-12-05');
    expect(emitted).toEqual(['2099-12-05']);
  });

  it('acepta límites de fecha con minDate y maxDate, que no reserva [formField]', () => {
    fixture = TestBed.createComponent(DatePickerComponent);
    fixture.componentRef.setInput('inputId', 'test-date');
    fixture.componentRef.setInput('label', 'Fecha');
    fixture.componentRef.setInput('minDate', '2024-02-01');
    fixture.componentRef.setInput('maxDate', '2026-06-14');
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#test-date')!;

    expect(input.min).toBe('2024-02-01');
    expect(input.max).toBe('2026-06-14');
  });
});
