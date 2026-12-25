import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, form } from '@angular/forms/signals';

import { DatePickerComponent } from './date-picker.component';
import { nativeDateInput, typeDate } from './date-picker.testing';

describe('DatePickerComponent', () => {
  let fixture: ComponentFixture<DatePickerComponent>;
  let root: HTMLElement;
  let emitted: string[];

  function create(inputs: Record<string, unknown> = {}): void {
    fixture = TestBed.createComponent(DatePickerComponent);
    root = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('inputId', 'test-date');
    fixture.componentRef.setInput('label', 'Fecha');
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    emitted = [];
    fixture.componentInstance.dateChange.subscribe((value) => emitted.push(value));
    fixture.detectChanges();
  }

  const field = () => root.querySelector<HTMLInputElement>('#test-date')!;
  const native = () => nativeDateInput(root, 'test-date');
  const trigger = () => root.querySelector<HTMLButtonElement>('button')!;
  const error = () => root.querySelector('[data-testid="test-date-error"]');
  const value = () => fixture.componentInstance.value();

  function type(text: string): void {
    typeDate(root, 'test-date', text);
    fixture.detectChanges();
  }

  it('muestra el valor con día de la semana y dd/mm/yy, asociado a su etiqueta', () => {
    create({ value: '2026-12-25' });

    expect(field().value).toBe('vie 25/12/26');
    expect(root.querySelector('label')!.htmlFor).toBe('test-date');
  });

  it('interpreta lo escrito al confirmar y lo emite una sola vez', () => {
    create({ value: '2026-12-01' });

    type('25/12/26');
    field().dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(value()).toBe('2026-12-25');
    expect(field().value).toBe('vie 25/12/26');
    expect(emitted).toEqual(['2026-12-25']);
  });

  it('confirma con Enter', () => {
    create();
    field().value = '5/1/26';
    field().dispatchEvent(new Event('input'));
    field().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    expect(value()).toBe('2026-01-05');
  });

  it('no emite mientras se escribe ni al salir sin cambios', () => {
    create({ value: '2026-12-25' });
    field().dispatchEvent(new Event('blur'));
    field().value = '1/1/20';
    field().dispatchEvent(new Event('input'));

    expect(value()).toBe('2026-12-25');
    expect(emitted).toEqual([]);
  });

  it('conserva el siglo al salir de una fecha antigua sin cambios', () => {
    create({ value: '1930-05-01' });
    type(field().value);

    expect(value()).toBe('1930-05-01');
  });

  it('emite vacío al borrar la fecha', () => {
    create({ value: '2026-12-25' });
    type('');

    expect(emitted).toEqual(['']);
    expect(error()).toBeNull();
  });

  it('conserva un texto que no es fecha, explica el error y no deja la fecha anterior', () => {
    create({ value: '2026-12-25' });
    type('31/02/26');

    expect(field().value).toBe('31/02/26');
    expect(emitted).toEqual(['']);
    expect(error()?.getAttribute('role')).toBe('alert');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(field().getAttribute('aria-describedby')).toContain(error()!.id);

    type('28/02/26');
    expect(error()).toBeNull();
    expect(value()).toBe('2026-02-28');
  });

  it('reset() descarta un texto que no es fecha', () => {
    create();
    type('mañana');
    fixture.componentInstance.reset();
    fixture.detectChanges();

    expect(field().value).toBe('');
    expect(error()).toBeNull();
  });

  it('un cambio externo actualiza el texto, salvo mientras se escribe', () => {
    create({ value: '2026-12-25' });
    fixture.componentRef.setInput('value', '2026-12-26');
    fixture.detectChanges();
    expect(field().value).toBe('sáb 26/12/26');

    field().value = '3/';
    field().dispatchEvent(new Event('input'));
    fixture.componentRef.setInput('value', '2026-12-27');
    fixture.detectChanges();
    expect(field().value).toBe('3/');
  });

  it('emite una fecha fuera de los límites y avisa, si el padre no muestra su error', () => {
    create({ minDate: '2024-02-01', maxDate: '2026-06-14' });
    expect(native().min).toBe('2024-02-01');
    expect(native().max).toBe('2026-06-14');

    type('01/01/24');
    expect(value()).toBe('2024-01-01');
    expect(error()?.textContent).toContain('01/02/24');

    type('15/06/26');
    expect(error()?.textContent).toContain('14/06/26');

    fixture.componentRef.setInput('errorMessage', 'Error del padre');
    fixture.detectChanges();
    expect(error()?.textContent?.trim()).toBe('Error del padre');
  });

  it('abre el calendario del navegador y toma la fecha elegida', () => {
    create();
    const showPicker = vi.fn();
    Object.defineProperty(native(), 'showPicker', { value: showPicker });
    trigger().click();
    expect(showPicker).toHaveBeenCalledTimes(1);

    native().value = '2026-12-25';
    native().dispatchEvent(new Event('input'));
    native().dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(field().value).toBe('vie 25/12/26');
    expect(emitted).toEqual(['2026-12-25']);
  });

  it('el campo nativo queda fuera del teclado y de los lectores de pantalla', () => {
    create();

    expect(native().tabIndex).toBe(-1);
    expect(native().getAttribute('aria-hidden')).toBe('true');
  });

  it('deshabilita el campo y el botón', () => {
    create({ disabled: true });

    expect(trigger().disabled).toBe(true);
    expect(field().disabled).toBe(true);
  });

  it('en Signal Forms, un texto que no es fecha invalida el campo y reset() lo limpia', () => {
    @Component({
      imports: [DatePickerComponent, FormField],
      template: `<app-date-picker inputId="test-date" label="Fecha" [formField]="form.date" />`,
    })
    class Host {
      readonly model = signal({ date: '' });
      readonly form = form(this.model);
    }
    const host = TestBed.createComponent(Host);
    host.detectChanges();
    const element = host.nativeElement as HTMLElement;

    typeDate(element, 'test-date', '31/13/26');
    host.detectChanges();
    expect(host.componentInstance.form().invalid()).toBe(true);
    expect(host.componentInstance.model().date).toBe('');

    host.componentInstance.form().reset();
    host.detectChanges();
    expect(host.componentInstance.form().valid()).toBe(true);
    expect(element.querySelector<HTMLInputElement>('#test-date')!.value).toBe('');
  });
});
