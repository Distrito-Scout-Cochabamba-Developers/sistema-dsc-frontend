import { Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';

import { notFuture } from './not-future.validator';

function dateForm(value: string, message?: string) {
  const model = signal({ date: value });
  const injector = TestBed.inject(Injector);
  return form(model, (p) => notFuture(p.date, message ? { message } : undefined), { injector });
}

describe('notFuture', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 2026-12-06 02:00 UTC = 2026-12-05 22:00 en Bolivia (UTC-4).
    vi.setSystemTime(new Date('2026-12-06T02:00:00Z'));
  });

  afterEach(() => vi.useRealTimers());

  it('acepta hoy en Bolivia aunque en UTC ya sea el día siguiente', () => {
    expect(dateForm('2026-12-05').date().errors()).toEqual([]);
  });

  it('acepta fechas pasadas y el campo vacío', () => {
    expect(dateForm('2025-03-15').date().errors()).toEqual([]);
    expect(dateForm('').date().errors()).toEqual([]);
  });

  it('rechaza una fecha posterior a hoy en Bolivia con kind notFuture', () => {
    const errors = dateForm('2026-12-06').date().errors();
    expect(errors.map((error) => error.kind)).toEqual(['notFuture']);
    expect(errors[0]?.message).toBeTruthy();
  });

  it('usa el mensaje propio si se indica', () => {
    const custom = 'mensaje propio';
    expect(dateForm('2027-01-01', custom).date().errors()[0]?.message).toBe(custom);
  });
});
