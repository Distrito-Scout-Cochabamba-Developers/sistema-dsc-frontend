import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReasonDialogComponent } from './reason-dialog';

@Component({
  imports: [ReasonDialogComponent],
  template: `
    <button type="button" data-testid="opener" (click)="open.set(true)">abrir</button>
    <app-reason-dialog
      [open]="open()"
      title="Corregir asistencia"
      [reasonRequired]="reasonRequired()"
      [maxLength]="maxLength()"
      [busy]="busy()"
      (confirmed)="onConfirmed($event)"
      (cancelled)="onCancelled()"
    >
      <p data-testid="message">mensaje</p>
    </app-reason-dialog>
  `,
})
class TestHost {
  readonly open = signal(false);
  readonly reasonRequired = signal(true);
  readonly maxLength = signal(255);
  readonly busy = signal(false);
  readonly confirmedReasons: string[] = [];
  cancelledCount = 0;

  onConfirmed(reason: string): void {
    this.confirmedReasons.push(reason);
  }

  onCancelled(): void {
    this.cancelledCount++;
    this.open.set(false);
  }
}

/** jsdom no implementa `showModal()` ni `close()`: se emulan con el atributo `open` y el evento `close`. */
function polyfillDialog(): void {
  const proto = HTMLDialogElement.prototype as HTMLDialogElement & Record<string, unknown>;
  if (typeof proto.showModal !== 'function') {
    proto.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
  }
  if (typeof proto.close !== 'function') {
    proto.close = function (this: HTMLDialogElement) {
      if (!this.hasAttribute('open')) return;
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
}

function setup(configure?: (host: TestHost) => void): {
  fixture: ComponentFixture<TestHost>;
  host: TestHost;
  root: HTMLElement;
} {
  polyfillDialog();
  const fixture = TestBed.createComponent(TestHost);
  configure?.(fixture.componentInstance);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  fixture.componentInstance.open.set(true);
  fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, root };
}

function dialogEl(root: HTMLElement): HTMLDialogElement {
  return root.querySelector('dialog')!;
}

function reasonField(root: HTMLElement): HTMLTextAreaElement {
  return dialogEl(root).querySelector('textarea')!;
}

function actionButton(root: HTMLElement, testId: string): HTMLButtonElement {
  return root.querySelector<HTMLButtonElement>(`[data-testid="${testId}"] button`)!;
}

function typeReason(fixture: ComponentFixture<TestHost>, root: HTMLElement, text: string): void {
  const field = reasonField(root);
  field.value = text;
  field.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

describe('ReasonDialogComponent', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.body.style.removeProperty('overflow');
  });

  it('se abre como modal con el mensaje proyectado y un campo de motivo etiquetado', () => {
    const { root } = setup();

    const dialog = dialogEl(root);
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(root.querySelector('[data-testid="message"]'))).toBe(true);
    const field = reasonField(root);
    expect(root.querySelector(`label[for="${field.id}"]`)).not.toBeNull();
  });

  it('con motivo obligatorio, confirmar queda deshabilitado hasta escribir un motivo no vacío', () => {
    const { fixture, root } = setup();
    const confirm = () => actionButton(root, 'reason-dialog-confirm');

    expect(reasonField(root).required).toBe(true);
    expect(confirm().disabled).toBe(true);

    typeReason(fixture, root, '   ');
    expect(confirm().disabled).toBe(true);

    typeReason(fixture, root, 'Se anotó por error');
    expect(confirm().disabled).toBe(false);
  });

  it('confirmar emite confirmed con el motivo sin espacios sobrantes', () => {
    const { fixture, host, root } = setup();

    typeReason(fixture, root, '  Llegó tarde y firmó la lista  ');
    actionButton(root, 'reason-dialog-confirm').click();
    fixture.detectChanges();

    expect(host.confirmedReasons).toEqual(['Llegó tarde y firmó la lista']);
  });

  it('con motivo opcional, se puede confirmar con el campo vacío y emite una cadena vacía', () => {
    const { fixture, host, root } = setup((h) => h.reasonRequired.set(false));

    expect(reasonField(root).required).toBe(false);
    const confirm = actionButton(root, 'reason-dialog-confirm');
    expect(confirm.disabled).toBe(false);

    confirm.click();
    fixture.detectChanges();

    expect(host.confirmedReasons).toEqual(['']);
  });

  it('limita el motivo a maxLength caracteres', () => {
    const { root } = setup((h) => h.maxLength.set(20));

    expect(reasonField(root).getAttribute('maxlength')).toBe('20');
  });

  it('cancelar emite cancelled y no confirmed', () => {
    const { fixture, host, root } = setup();

    typeReason(fixture, root, 'motivo');
    actionButton(root, 'reason-dialog-cancel').click();
    fixture.detectChanges();

    expect(host.cancelledCount).toBe(1);
    expect(host.confirmedReasons).toEqual([]);
    expect(dialogEl(root).open).toBe(false);
  });

  it('cerrar con Esc emite cancelled', () => {
    const { fixture, host, root } = setup();

    dialogEl(root).dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();

    expect(host.cancelledCount).toBe(1);
  });

  it('al volver a abrirse empieza con el motivo vacío', () => {
    const { fixture, host, root } = setup();
    typeReason(fixture, root, 'motivo anterior');
    actionButton(root, 'reason-dialog-cancel').click();
    fixture.detectChanges();

    host.open.set(true);
    fixture.detectChanges();

    expect(reasonField(root).value).toBe('');
    expect(actionButton(root, 'reason-dialog-confirm').disabled).toBe(true);
  });

  it('mientras está ocupado no se puede cancelar, confirmar ni cerrar con Esc', () => {
    const { fixture, host, root } = setup();
    typeReason(fixture, root, 'motivo');
    host.busy.set(true);
    fixture.detectChanges();

    expect(actionButton(root, 'reason-dialog-confirm').disabled).toBe(true);
    expect(actionButton(root, 'reason-dialog-cancel').disabled).toBe(true);
    expect(reasonField(root).disabled).toBe(true);

    dialogEl(root).dispatchEvent(new Event('cancel', { cancelable: true }));
    fixture.detectChanges();

    expect(host.cancelledCount).toBe(0);
    expect(host.confirmedReasons).toEqual([]);
  });
});
