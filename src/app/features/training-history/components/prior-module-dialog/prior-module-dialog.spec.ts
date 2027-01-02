import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  type TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationToastService } from '@core/services/notification-toast.service';
import { pressEnter } from '@shared/components/overlays/dialog/dialog.testing';
import { typeDate } from '@shared/components/form-controls/date-picker/date-picker.testing';

import type { PriorModuleRecordDto } from '../../training-history.models';
import { PriorModuleDialog } from './prior-module-dialog';

@Component({
  imports: [PriorModuleDialog],
  template: `
    <button type="button" data-testid="opener" (click)="open.set(true)">abrir</button>
    <app-prior-module-dialog
      [open]="open()"
      [personId]="42"
      leaderName="Ana Rojas"
      (registered)="onRegistered($event)"
      (closed)="onClosed()"
    />
  `,
})
class TestHost {
  readonly open = signal(false);
  readonly registered: PriorModuleRecordDto[] = [];
  closedCount = 0;

  onRegistered(record: PriorModuleRecordDto): void {
    this.registered.push(record);
    this.open.set(false);
  }

  onClosed(): void {
    this.closedCount++;
    this.open.set(false);
  }
}

const MODULES = [
  { id: 12, name: 'Introducción al Programa', description: null, trainingLines: [] },
  { id: 18, name: 'Gestión de grupos', description: null, trainingLines: [] },
];

const RECORD: PriorModuleRecordDto = {
  id: 9,
  personId: 42,
  moduleId: 18,
  approvalDate: '2023-02-01',
  origin: 'MANUAL_REGISTRATION',
  registeredBy: { personId: 7, fullName: 'Luis Paz' },
  registeredAt: '2026-12-05T14:20:00Z',
  certificateFileId: 301,
};

const PRIOR_MODULES_URL = '/api/v1/leaders/42/prior-modules';

/** jsdom no implementa `showModal()` ni `close()`. */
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

function setup() {
  polyfillDialog();
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const toast = TestBed.inject(NotificationToastService);
  const success = vi.spyOn(toast, 'success');
  const fixture = TestBed.createComponent(TestHost);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  return { fixture, http, host: fixture.componentInstance, success };
}

function root(fixture: ComponentFixture<TestHost>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function byTestId<T extends HTMLElement = HTMLElement>(
  fixture: ComponentFixture<TestHost>,
  id: string,
): T | null {
  return root(fixture).querySelector<T>(`[data-testid="${id}"]`);
}

function openDialog(fixture: ComponentFixture<TestHost>, http: HttpTestingController): void {
  byTestId(fixture, 'opener')!.click();
  fixture.detectChanges();
  http.expectOne('/api/v1/training-modules').flush(MODULES);
  fixture.detectChanges();
}

function cancelButton(fixture: ComponentFixture<TestHost>): HTMLButtonElement {
  return root(fixture).querySelector<HTMLButtonElement>('[data-testid="prior-module-cancel"] button')!;
}

function moduleSelect(fixture: ComponentFixture<TestHost>): HTMLSelectElement {
  return root(fixture).querySelector<HTMLSelectElement>('select')!;
}

function dateInput(fixture: ComponentFixture<TestHost>): HTMLInputElement {
  return root(fixture).querySelector<HTMLInputElement>('input#prior-module-date')!;
}

function chooseModule(fixture: ComponentFixture<TestHost>, value: string): void {
  const select = moduleSelect(fixture);
  select.value = value;
  select.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function enterDate(fixture: ComponentFixture<TestHost>, value: string): void {
  typeDate(root(fixture), 'prior-module-date', value);
  fixture.detectChanges();
}

function typeNotes(fixture: ComponentFixture<TestHost>, value: string): void {
  const textarea = root(fixture).querySelector<HTMLTextAreaElement>('textarea')!;
  textarea.value = value;
  textarea.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

function pickFile(fixture: ComponentFixture<TestHost>, file: File): void {
  const input = root(fixture).querySelector<HTMLInputElement>('input[type="file"]')!;
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  input.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function certificate(): File {
  return new File(['%PDF'], 'cert.pdf', { type: 'application/pdf' });
}

function fillValidForm(fixture: ComponentFixture<TestHost>): File {
  const file = certificate();
  chooseModule(fixture, '18');
  enterDate(fixture, '2023-02-01');
  pickFile(fixture, file);
  return file;
}

async function submitForm(fixture: ComponentFixture<TestHost>): Promise<void> {
  root(fixture)
    .querySelector('form')!
    .dispatchEvent(new Event('submit', { cancelable: true }));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

async function settle(fixture: ComponentFixture<TestHost>): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve));
  await fixture.whenStable();
  fixture.detectChanges();
}

function expectUpload(http: HttpTestingController): TestRequest {
  const req = http.expectOne((r) => r.method === 'POST' && r.url === '/api/v1/files');
  return req;
}

function problem(type: string, status: number) {
  return [
    { type, title: 'Error', status, detail: 'detalle de la API' },
    { status, statusText: 'Error', headers: { 'Content-Type': 'application/problem+json' } },
  ] as const;
}

describe('PriorModuleDialog', () => {
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    document.body.innerHTML = '';
  });

  it('cerrado no pide el catálogo; al abrirse ofrece los módulos del catálogo', () => {
    const { fixture, http } = setup();
    http.expectNone('/api/v1/training-modules');
    expect(root(fixture).querySelector('dialog')!.open).toBe(false);

    openDialog(fixture, http);

    expect(root(fixture).querySelector('dialog')!.open).toBe(true);
    const values = Array.from(moduleSelect(fixture).options)
      .map((option) => option.value)
      .filter(Boolean);
    expect(values).toEqual(['12', '18']);
  });

  it('sin datos no envía nada y marca módulo, fecha y certificado con errores accesibles', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);

    await submitForm(fixture);

    expect(byTestId(fixture, 'prior-module-module-error')?.getAttribute('role')).toBe('alert');
    expect(byTestId(fixture, 'prior-module-date-error')?.getAttribute('role')).toBe('alert');
    expect(
      root(fixture).querySelector('input[type="file"]')!.getAttribute('aria-invalid'),
    ).toBe('true');
    http.expectNone('/api/v1/files');
  });

  it('asocia los errores de fecha y observaciones a su campo', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);
    enterDate(fixture, '2999-01-01');
    typeNotes(fixture, 'x'.repeat(501));

    await submitForm(fixture);

    const dateErrorId = byTestId(fixture, 'prior-module-date-error')?.id;
    const notesErrorId = byTestId(fixture, 'prior-module-notes-error')?.id;
    expect(dateErrorId).toBeTruthy();
    expect(notesErrorId).toBeTruthy();
    expect(dateInput(fixture).getAttribute('aria-describedby')?.split(' ')).toContain(dateErrorId);
    expect(
      root(fixture).querySelector('textarea')!.getAttribute('aria-describedby')?.split(' '),
    ).toContain(notesErrorId);
    http.expectNone('/api/v1/files');
  });

  it('rechaza en cliente una fecha de aprobación futura', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);
    enterDate(fixture, '2999-01-01');

    await submitForm(fixture);

    expect(byTestId(fixture, 'prior-module-date-error')).not.toBeNull();
    http.expectNone('/api/v1/files');
  });

  it('sube el certificado, registra el módulo, avisa con un toast y emite el registro', async () => {
    const { fixture, http, host, success } = setup();
    openDialog(fixture, http);
    const file = fillValidForm(fixture);
    typeNotes(fixture, '  Curso 2023 en La Paz  ');

    await submitForm(fixture);

    const upload = expectUpload(http);
    const body = upload.request.body as FormData;
    expect(body.get('file')).toBe(file);
    expect(body.get('purpose')).toBe('PRIOR_MODULE_CERTIFICATE');
    upload.flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);

    const register = http.expectOne(PRIOR_MODULES_URL);
    expect(register.request.method).toBe('POST');
    expect(register.request.body).toEqual({
      moduleId: 18,
      approvalDate: '2023-02-01',
      certificateFileId: 301,
      notes: 'Curso 2023 en La Paz',
    });
    register.flush(RECORD, { status: 201, statusText: 'Created' });
    await settle(fixture);

    expect(host.registered).toEqual([RECORD]);
    expect(success).toHaveBeenCalledTimes(1);
    expect(root(fixture).querySelector('dialog')!.open).toBe(false);
  });

  it.each(['Enter', 'clic'])('envía una sola vez con %s', async (way) => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    for (let attempt = 0; attempt < 2; attempt++) {
      if (way === 'Enter') {
        pressEnter(dateInput(fixture));
      } else {
        byTestId(fixture, 'prior-module-submit')!.querySelector('button')!.click();
      }
    }
    await settle(fixture);
    expectUpload(http);
  });

  it('sin observaciones envía notes nulo', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);
    expectUpload(http).flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);

    const register = http.expectOne(PRIOR_MODULES_URL);
    expect(register.request.body.notes).toBeNull();
    register.flush(RECORD);
    await settle(fixture);
  });

  it('mientras guarda no se puede cerrar ni cancelar', async () => {
    const { fixture, http, host } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);

    expect(byTestId(fixture, 'dialog-close')).toBeNull();
    expect(cancelButton(fixture).disabled).toBe(true);
    expectUpload(http).flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);
    http.expectOne(PRIOR_MODULES_URL).flush(RECORD);
    await settle(fixture);
    expect(host.closedCount).toBe(0);
  });

  it('una fecha futura según el servidor se muestra en el campo de fecha', async () => {
    const { fixture, http, host } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);
    expectUpload(http).flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);
    http
      .expectOne(PRIOR_MODULES_URL)
      .flush(...problem('urn:dsc:training-history:approval-date-in-future', 400));
    await settle(fixture);

    expect(byTestId(fixture, 'prior-module-date-error')?.getAttribute('role')).toBe('alert');
    expect(host.registered).toEqual([]);
    expect(root(fixture).querySelector('dialog')!.open).toBe(true);
  });

  it('un módulo inexistente según el servidor se muestra en el campo de módulo', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);
    expectUpload(http).flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);
    http
      .expectOne(PRIOR_MODULES_URL)
      .flush(...problem('urn:dsc:training-history:module-not-found', 400));
    await settle(fixture);

    expect(byTestId(fixture, 'prior-module-module-error')).not.toBeNull();
  });

  it('un duplicado muestra un error general y al reintentar no vuelve a subir el certificado', async () => {
    const { fixture, http, host } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);
    expectUpload(http).flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);
    http
      .expectOne(PRIOR_MODULES_URL)
      .flush(...problem('urn:dsc:training-history:duplicate-prior-module', 409));
    await settle(fixture);

    const apiError = byTestId(fixture, 'prior-module-api-error');
    expect(apiError?.getAttribute('role')).toBe('alert');
    expect(host.registered).toEqual([]);

    enterDate(fixture, '2023-02-02');
    await submitForm(fixture);
    http.expectNone('/api/v1/files');
    const retry = http.expectOne(PRIOR_MODULES_URL);
    expect(retry.request.body.certificateFileId).toBe(301);
    retry.flush(RECORD);
    await settle(fixture);
    expect(host.registered).toEqual([RECORD]);
  });

  it('un certificado ya usado se marca en el campo y obliga a subir de nuevo al reintentar', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);
    expectUpload(http).flush({ id: 301, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);
    http
      .expectOne(PRIOR_MODULES_URL)
      .flush(...problem('urn:dsc:training-history:certificate-already-used', 409));
    await settle(fixture);

    const fileInput = root(fixture).querySelector('input[type="file"]')!;
    expect(fileInput.getAttribute('aria-invalid')).toBe('true');

    pickFile(fixture, certificate());
    await submitForm(fixture);
    expectUpload(http).flush({ id: 302, originalName: 'cert.pdf', contentType: 'application/pdf', sizeBytes: 4 });
    await settle(fixture);
    const retry = http.expectOne(PRIOR_MODULES_URL);
    expect(retry.request.body.certificateFileId).toBe(302);
    retry.flush(RECORD);
    await settle(fixture);
  });

  it('si falla la subida del certificado no registra y lo informa', async () => {
    const { fixture, http } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);

    await submitForm(fixture);
    expectUpload(http).flush(...problem('urn:dsc:files:too-large', 413));
    await settle(fixture);

    http.expectNone(PRIOR_MODULES_URL);
    expect(byTestId(fixture, 'prior-module-api-error')?.getAttribute('role')).toBe('alert');
  });

  it('si no carga el catálogo de módulos lo informa', () => {
    const { fixture, http } = setup();
    byTestId(fixture, 'opener')!.click();
    fixture.detectChanges();
    http
      .expectOne('/api/v1/training-modules')
      .flush(null, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(byTestId(fixture, 'prior-module-modules-error')?.getAttribute('role')).toBe('alert');
  });

  it('cancelar emite closed y al reabrir el formulario empieza vacío', async () => {
    const { fixture, http, host } = setup();
    openDialog(fixture, http);
    fillValidForm(fixture);
    await submitForm(fixture);
    expectUpload(http).flush(...problem('urn:dsc:files:too-large', 413));
    await settle(fixture);

    cancelButton(fixture).click();
    fixture.detectChanges();
    expect(host.closedCount).toBe(1);

    byTestId(fixture, 'opener')!.click();
    fixture.detectChanges();
    expect(moduleSelect(fixture).value).toBe('');
    expect(dateInput(fixture).value).toBe('');
    expect(root(fixture).querySelectorAll('[data-testid="file-upload-item"]')).toHaveLength(0);
    expect(byTestId(fixture, 'prior-module-api-error')).toBeNull();
  });
});
