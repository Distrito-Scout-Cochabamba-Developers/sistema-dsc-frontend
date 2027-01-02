import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormField, form, required } from '@angular/forms/signals';

import { SelectComponent } from './select.component';

describe('SelectComponent', () => {
  let fixture: ComponentFixture<SelectComponent>;
  let root: HTMLElement;

  function create(inputs: Record<string, unknown> = {}): void {
    fixture = TestBed.createComponent(SelectComponent);
    root = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('inputId', 'test-select');
    fixture.componentRef.setInput('label', 'Rama');
    fixture.componentRef.setInput('options', [{ value: 'CUBS', label: 'Lobatos' }]);
    set(inputs);
  }

  function set(inputs: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
  }

  const field = () => root.querySelector<HTMLSelectElement>('select')!;
  const error = () => root.querySelector('[role="alert"]');
  const describedBy = () => field().getAttribute('aria-describedby')?.split(' ') ?? [];

  it('con error se marca inválido y asocia el mensaje; al corregirlo no queda rastro', () => {
    create({ errorMessage: 'Elige la rama.' });

    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(error()?.textContent?.trim()).toBe('Elige la rama.');
    expect(describedBy()).toEqual([error()!.id]);

    set({ errorMessage: '' });
    expect(field().hasAttribute('aria-invalid')).toBe(false);
    expect(field().hasAttribute('aria-describedby')).toBe(false);
    expect(error()).toBeNull();
  });

  it('asocia a la vez la ayuda, el error y la descripción externa', () => {
    create({ hint: 'Tu rama actual.', ariaDescribedBy: 'extra', errorMessage: 'Elige la rama.' });

    expect(describedBy()).toEqual([root.querySelector('p')!.id, error()!.id, 'extra']);
  });

  it('en Signal Forms se marca inválido solo tras visitarlo, aunque el padre muestre el mensaje', () => {
    @Component({
      imports: [SelectComponent, FormField],
      template: `<app-select inputId="test-select" label="Rama" [options]="options" [formField]="form.branch" />`,
    })
    class Host {
      readonly options = [{ value: 'CUBS', label: 'Lobatos' }];
      readonly model = signal({ branch: '' });
      readonly form = form(this.model, (p) => required(p.branch));
    }
    const host = TestBed.createComponent(Host);
    host.detectChanges();
    root = host.nativeElement as HTMLElement;
    expect(field().hasAttribute('aria-invalid')).toBe(false);

    field().dispatchEvent(new Event('blur'));
    host.detectChanges();
    expect(field().getAttribute('aria-invalid')).toBe('true');

    field().value = 'CUBS';
    field().dispatchEvent(new Event('change'));
    host.detectChanges();
    expect(field().hasAttribute('aria-invalid')).toBe(false);
  });
});
