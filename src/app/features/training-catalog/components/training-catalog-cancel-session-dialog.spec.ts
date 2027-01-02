import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { pressEnter, pressEscape } from '@shared/components/overlays/dialog/dialog.testing';

import type { AdminModuleSessionApiDto } from '../training-catalog.models';
import { TrainingCatalogCancelSessionDialog } from './training-catalog-cancel-session-dialog';

@Component({
  imports: [TrainingCatalogCancelSessionDialog],
  template: `
    <app-training-catalog-cancel-session-dialog
      [open]="open()"
      [session]="session"
      [cancelError]="error()"
      [submitting]="submitting()"
      (closed)="onClosed()"
      (confirmed)="onConfirmed($event)"
    />
  `,
})
class Host {
  readonly session = { id: 2, moduleName: 'Campismo' } as AdminModuleSessionApiDto;
  readonly open = signal(true);
  readonly error = signal('');
  readonly submitting = signal(false);
  readonly confirmed: string[] = [];
  closed = 0;

  onClosed(): void {
    this.closed++;
    this.open.set(false);
  }

  onConfirmed(reason: string): void {
    this.confirmed.push(reason);
    this.submitting.set(true);
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  const root = fixture.nativeElement as HTMLElement;
  // Fuera del documento, un botón no envía su formulario.
  document.body.append(root);
  fixture.detectChanges();
  const dialog = root.querySelector('dialog')!;
  const reason = () => root.querySelector<HTMLInputElement>('#cancel-session-reason')!;
  const typeReason = (value: string) => {
    reason().value = value;
    reason().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const run = (action: () => void) => {
    action();
    fixture.detectChanges();
  };
  const click = (selector: string) =>
    run(() => root.querySelector<HTMLElement>(selector)!.click());
  return { fixture, host: fixture.componentInstance, dialog, reason, typeReason, run, click };
}

const BACK = '[data-testid="cancel-session-back"] button';
const CONFIRM = '[data-testid="cancel-session-confirm"] button';

describe('TrainingCatalogCancelSessionDialog', () => {
  it('las acciones son hijas directas del pie, que las apila en móvil', () => {
    const { dialog } = setup();
    const actions = [...dialog.querySelectorAll('footer > app-button')];
    expect(actions.map((action) => action.getAttribute('data-testid'))).toEqual(['cancel-session-back', 'cancel-session-confirm']);
  });

  it('identifica la programación y limita el motivo a 255 caracteres', () => {
    const { host, dialog, reason } = setup();
    expect(dialog.textContent).toContain(host.session.moduleName);
    expect(reason().maxLength).toBe(255);
  });

  it('Volver cierra sin cancelar la programación', () => {
    const { host, dialog, click } = setup();
    click(BACK);
    expect([host.closed, host.confirmed.length, dialog.open]).toEqual([1, 0, false]);
  });

  it('Escape cierra sin cancelar la programación', () => {
    const { host, dialog, run } = setup();
    run(() => pressEscape(dialog));
    expect([host.closed, host.confirmed.length, dialog.open]).toEqual([1, 0, false]);
  });

  it('la X cierra sin cancelar la programación', () => {
    const { host, click } = setup();
    click('[data-testid="dialog-close"]');
    expect([host.closed, host.confirmed.length]).toEqual([1, 0]);
  });

  it('no se puede cerrar mientras cancela', () => {
    const { host, dialog, run, click } = setup();
    click(CONFIRM);
    click(BACK);
    run(() => pressEscape(dialog));
    expect(dialog.querySelector('[data-testid="dialog-close"]')).toBeNull();
    expect([host.closed, dialog.open]).toEqual([0, true]);
  });

  it('se abre con el foco en el motivo', () => {
    const { reason } = setup();
    expect(document.activeElement).toBe(reason());
  });

  it('el botón confirma una vez con el motivo sin espacios sobrantes', () => {
    const { host, typeReason, click } = setup();
    typeReason('  Lluvia  ');
    click(CONFIRM);
    click(CONFIRM);
    expect(host.confirmed).toEqual(['Lluvia']);
  });

  it('Enter confirma una vez, también sin motivo', () => {
    const { host, reason, run } = setup();
    run(() => pressEnter(reason()));
    run(() => pressEnter(reason()));
    expect(host.confirmed).toEqual(['']);
  });

  it('un rechazo conserva el motivo y permite reintentar', () => {
    const { host, dialog, reason, typeReason, run, click } = setup();
    typeReason('Lluvia');
    click(CONFIRM);
    run(() => {
      host.error.set('Ya tiene asistencia.');
      host.submitting.set(false);
    });

    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('[role="alert"]')!.textContent).toContain(host.error());
    expect(reason().value).toBe('Lluvia');
    click(CONFIRM);
    expect(host.confirmed).toEqual(['Lluvia', 'Lluvia']);
  });

  it('limpia el motivo al volver a abrirse', () => {
    const { host, reason, typeReason, run, click } = setup();
    typeReason('Lluvia');
    click(BACK);
    run(() => host.open.set(true));
    expect(reason().value).toBe('');
  });
});
