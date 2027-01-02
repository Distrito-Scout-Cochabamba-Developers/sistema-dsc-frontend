import { Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';

import { endNotBeforeStart } from './end-not-before-start.validator';

function periodForm(start: string, end: string, message?: string) {
  const model = signal({ start, end });
  const injector = TestBed.inject(Injector);
  return form(
    model,
    (p) => endNotBeforeStart(p.end, p.start, message ? { message } : undefined),
    { injector },
  );
}

describe('endNotBeforeStart', () => {
  it('rechaza un fin anterior al inicio, con el error solo en el campo de fin', () => {
    const period = periodForm('2026-12-10', '2026-12-09');
    const errors = period.end().errors();
    expect(errors.map((error) => error.kind)).toEqual(['endNotBeforeStart']);
    expect(errors[0]?.message).toBeTruthy();
    expect(period.start().errors()).toEqual([]);
    expect(period().valid()).toBe(false);
  });

  it('acepta un fin igual o posterior al inicio', () => {
    expect(periodForm('2026-12-10', '2026-12-10').end().errors()).toEqual([]);
    expect(periodForm('2026-12-10', '2027-01-01').end().errors()).toEqual([]);
  });

  it('acepta el fin vacío y el inicio vacío', () => {
    expect(periodForm('2026-12-10', '').end().errors()).toEqual([]);
    expect(periodForm('', '2026-12-09').end().errors()).toEqual([]);
  });

  it('vuelve a validar al cambiar el fin', () => {
    const period = periodForm('2026-12-10', '2026-12-10');
    period.end().value.set('2026-12-09');
    expect(period.end().valid()).toBe(false);
    period.end().value.set('2026-12-10');
    expect(period.end().valid()).toBe(true);
  });

  it('vuelve a validar el fin al cambiar el inicio', () => {
    const period = periodForm('', '2026-12-09');
    expect(period.end().valid()).toBe(true);
    period.start().value.set('2026-12-10');
    expect(period.end().valid()).toBe(false);
    period.start().value.set('2026-12-09');
    expect(period.end().valid()).toBe(true);
  });

  it('usa el mensaje propio si se indica', () => {
    const custom = 'mensaje propio';
    expect(periodForm('2026-12-10', '2026-12-09', custom).end().errors()[0]?.message).toBe(custom);
  });
});
