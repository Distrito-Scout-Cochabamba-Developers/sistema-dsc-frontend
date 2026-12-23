import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { RadioGroupComponent, type RadioOption } from './radio-group.component';

const OPTIONS: readonly RadioOption[] = [
  { value: 'CONFIRM', label: 'Confirmar' },
  { value: 'NOT_YET', label: 'Todavía no' },
];

describe('RadioGroupComponent', () => {
  let fixture: ComponentFixture<RadioGroupComponent>;
  let root: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(RadioGroupComponent);
    fixture.componentRef.setInput('name', 'decision-1');
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.componentRef.setInput('value', 'NOT_YET');
    fixture.detectChanges();
    root = fixture.nativeElement as HTMLElement;
  });

  it('usa disposición vertical por defecto y permite cambiar a horizontal', () => {
    const group = root.querySelector<HTMLElement>('[data-testid="radio-group-list"]')!;
    expect(group.getAttribute('data-orientation')).toBe('vertical');

    fixture.componentRef.setInput('orientation', 'horizontal');
    fixture.detectChanges();

    expect(group.getAttribute('data-orientation')).toBe('horizontal');
  });

  it('actualiza el valor seleccionado al elegir una opción y respeta disabled', () => {
    const radios = root.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect(radios[0]!.checked).toBe(false);
    expect(radios[1]!.checked).toBe(true);

    radios[0]!.click();
    radios[0]!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('CONFIRM');

    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    fixture.componentInstance.selectOption('NOT_YET');
    expect(fixture.componentInstance.value()).toBe('CONFIRM');
  });
});
