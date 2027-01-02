import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { pressEscape } from '@shared/components/overlays/dialog/dialog.testing';

import { TrainingCatalogDeleteDialog } from './training-catalog-delete-dialog';

@Component({
  imports: [TrainingCatalogDeleteDialog],
  template: `
    <app-training-catalog-delete-dialog
      [open]="open()"
      [module]="module"
      [deleteError]="error()"
      [submitting]="submitting()"
      (closed)="onClosed()"
      (confirmed)="onConfirmed()"
    />
  `,
})
class Host {
  readonly module = { id: 1, name: 'Campismo', description: null, trainingLines: [] };
  readonly open = signal(true);
  readonly error = signal('');
  readonly submitting = signal(false);
  closed = 0;
  confirmed = 0;

  onClosed(): void {
    this.closed++;
    this.open.set(false);
  }

  onConfirmed(): void {
    this.confirmed++;
    this.submitting.set(true);
  }
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const dialog = root.querySelector('dialog')!;
  const click = (selector: string) => {
    root.querySelector<HTMLElement>(selector)!.click();
    fixture.detectChanges();
  };
  const escape = () => {
    pressEscape(dialog);
    fixture.detectChanges();
  };
  return { fixture, host: fixture.componentInstance, dialog, click, escape };
}

const CANCEL = '[data-testid="delete-module-cancel"] button';
const CONFIRM = '[data-testid="delete-module-confirm"] button';

describe('TrainingCatalogDeleteDialog', () => {
  it('las acciones son hijas directas del pie, que las apila en móvil', () => {
    const { dialog } = setup();
    const actions = [...dialog.querySelectorAll('footer > app-button')];
    expect(actions.map((action) => action.getAttribute('data-testid'))).toEqual(['delete-module-cancel', 'delete-module-confirm']);
  });

  it('identifica el módulo que se va a eliminar', () => {
    const { host, dialog } = setup();
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain(host.module.name);
  });

  it('Cancelar cierra sin confirmar', () => {
    const { host, dialog, click } = setup();
    click(CANCEL);
    expect([host.closed, host.confirmed, dialog.open]).toEqual([1, 0, false]);
  });

  it('Escape cierra sin confirmar', () => {
    const { host, dialog, escape } = setup();
    escape();
    expect([host.closed, host.confirmed, dialog.open]).toEqual([1, 0, false]);
  });

  it('la X cierra sin confirmar', () => {
    const { host, click } = setup();
    click('[data-testid="dialog-close"]');
    expect([host.closed, host.confirmed]).toEqual([1, 0]);
  });

  it('no se puede cerrar mientras elimina', () => {
    const { host, dialog, click, escape } = setup();
    click(CONFIRM);
    click(CANCEL);
    escape();
    expect(dialog.querySelector('[data-testid="dialog-close"]')).toBeNull();
    expect([host.closed, dialog.open]).toEqual([0, true]);
  });

  it('confirma una sola vez aunque se insista mientras elimina', () => {
    const { host, click } = setup();
    click(CONFIRM);
    click(CONFIRM);
    expect([host.closed, host.confirmed]).toEqual([0, 1]);
  });

  it('un rechazo se muestra con la ventana abierta y permite reintentar', () => {
    const { fixture, host, dialog, click } = setup();
    click(CONFIRM);
    host.error.set('Tiene programaciones.');
    host.submitting.set(false);
    fixture.detectChanges();

    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('[role="alert"]')!.textContent).toContain(host.error());
    click(CONFIRM);
    expect(host.confirmed).toBe(2);
  });
});
