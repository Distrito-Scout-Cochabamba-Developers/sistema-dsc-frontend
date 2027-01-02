import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { pressEscape } from '@shared/components/overlays/dialog/dialog.testing';

import type { CalendarSessionApiDto } from '../training-calendar.models';
import { TrainingCalendarEnrollDialog } from './training-calendar-enroll-dialog';

const SESSION = {
  id: 7,
  moduleName: 'Campismo',
  status: 'SCHEDULED',
  capacity: 20,
  enrolledCount: 3,
  startsAt: '2099-12-05T08:30:00-04:00',
  endsAt: '2099-12-05T12:30:00-04:00',
  location: 'Casa Distrital',
} as CalendarSessionApiDto;

@Component({
  imports: [TrainingCalendarEnrollDialog],
  template: `
    <app-training-calendar-enroll-dialog
      [open]="open()"
      [session]="session"
      [authenticated]="authenticated()"
      [enrollError]="error()"
      [submitting]="submitting()"
      (closed)="onClosed()"
      (confirmed)="onConfirmed()"
      (loginRequested)="logins = logins + 1"
    />
  `,
})
class Host {
  readonly session = SESSION;
  readonly open = signal(true);
  readonly authenticated = signal(true);
  readonly error = signal('');
  readonly submitting = signal(false);
  closed = 0;
  confirmed = 0;
  logins = 0;

  onClosed(): void {
    this.closed++;
    this.open.set(false);
  }

  onConfirmed(): void {
    this.confirmed++;
    this.submitting.set(true);
  }
}

function setup(authenticated = true) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  host.authenticated.set(authenticated);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const dialog = root.querySelector('dialog')!;
  const button = (id: string) =>
    root.querySelector<HTMLButtonElement>(`[data-testid="${id}"] button`);
  const run = (action: () => void) => {
    action();
    fixture.detectChanges();
  };
  const counts = () => [host.confirmed, host.logins, host.closed];
  return { host, dialog, button, run, counts };
}

describe('TrainingCalendarEnrollDialog', () => {
  it.each([
    [true, ['enroll-close', 'enroll-confirm']],
    [false, ['enroll-close', 'enroll-login']],
  ])('con cuenta: %s, las acciones son hijas directas del pie, que las apila en móvil', (authenticated, ids) => {
    const { dialog } = setup(authenticated);
    const actions = [...dialog.querySelectorAll('footer > app-button')];
    expect(actions.map((action) => action.getAttribute('data-testid'))).toEqual(ids);
  });

  it('sin cuenta solo ofrece iniciar sesión', () => {
    const { button, run, counts } = setup(false);
    expect(button('enroll-confirm')).toBeNull();
    run(() => button('enroll-login')!.click());
    expect(counts()).toEqual([0, 1, 0]);
  });

  it('con cuenta confirma una sola vez aunque se insista', () => {
    const { button, run, counts } = setup();
    expect(button('enroll-login')).toBeNull();
    run(() => button('enroll-confirm')!.click());
    run(() => button('enroll-confirm')!.click());
    expect(counts()).toEqual([1, 0, 0]);
  });

  it('Cancelar cierra sin inscribir', () => {
    const { dialog, button, run, counts } = setup();
    run(() => button('enroll-close')!.click());
    expect(counts()).toEqual([0, 0, 1]);
    expect(dialog.open).toBe(false);
  });

  it('Escape cierra sin inscribir', () => {
    const { dialog, run, counts } = setup();
    run(() => pressEscape(dialog));
    expect(counts()).toEqual([0, 0, 1]);
    expect(dialog.open).toBe(false);
  });

  it('un rechazo se muestra con la ventana abierta y permite reintentar', () => {
    const { host, dialog, button, run, counts } = setup();
    run(() => button('enroll-confirm')!.click());
    run(() => {
      host.error.set('Sin cupos.');
      host.submitting.set(false);
    });
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('[role="alert"]')!.textContent).toContain(host.error());
    run(() => button('enroll-confirm')!.click());
    expect(counts()).toEqual([2, 0, 0]);
  });

  it('la X cierra sin inscribir', () => {
    const { dialog, run, counts } = setup();
    run(() => dialog.querySelector<HTMLElement>('[data-testid="dialog-close"]')!.click());
    expect(counts()).toEqual([0, 0, 1]);
  });

  it('no se puede cerrar mientras inscribe', () => {
    const { dialog, button, run, counts } = setup();
    run(() => button('enroll-confirm')!.click());
    run(() => button('enroll-close')!.click());
    run(() => pressEscape(dialog));
    expect(dialog.querySelector('[data-testid="dialog-close"]')).toBeNull();
    expect(counts()).toEqual([1, 0, 0]);
    expect(dialog.open).toBe(true);
  });
});
