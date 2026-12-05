import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FileUploadComponent } from './file-upload';

const MB = 1024 * 1024;

function makeFile(name: string, type: string, sizeBytes = 1000): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

function setup(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(FileUploadComponent);
  fixture.componentRef.setInput('inputId', 'cert');
  fixture.componentRef.setInput('label', 'Certificado');
  fixture.componentRef.setInput('accept', 'application/pdf,image/jpeg,image/png');
  for (const [key, value] of Object.entries(inputs)) {
    fixture.componentRef.setInput(key, value);
  }
  const emitted: (readonly File[])[] = [];
  fixture.componentInstance.filesChange.subscribe((files) => emitted.push(files));
  fixture.detectChanges();
  return { fixture, emitted, root: fixture.nativeElement as HTMLElement };
}

function fileInput(root: HTMLElement): HTMLInputElement {
  return root.querySelector<HTMLInputElement>('input[type="file"]')!;
}

function pick(fixture: ComponentFixture<FileUploadComponent>, ...files: File[]): void {
  const input = fileInput(fixture.nativeElement as HTMLElement);
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change'));
  fixture.detectChanges();
}

function items(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-testid="file-upload-item"]'));
}

function alertsOf(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[role="alert"]'));
}

describe('FileUploadComponent (provisional #185)', () => {
  it('el input de archivo está etiquetado y refleja accept y required', () => {
    const { root } = setup({ required: true });
    const input = fileInput(root);
    expect(input.id).toBe('cert');
    expect(root.querySelector(`label[for="cert"]`)).not.toBeNull();
    expect(input.accept).toBe('application/pdf,image/jpeg,image/png');
    expect(input.required).toBe(true);
  });

  it('al elegir un archivo válido emite la lista vigente y lo muestra', () => {
    const { fixture, emitted, root } = setup();
    const file = makeFile('cert.pdf', 'application/pdf');
    pick(fixture, file);
    expect(emitted).toEqual([[file]]);
    expect(items(root)).toHaveLength(1);
    expect(items(root)[0]!.textContent).toContain('cert.pdf');
    expect(alertsOf(root)).toHaveLength(0);
  });

  it('con un solo archivo, elegir otro reemplaza al anterior', () => {
    const { fixture, emitted } = setup();
    const first = makeFile('a.pdf', 'application/pdf');
    const second = makeFile('b.png', 'image/png');
    pick(fixture, first);
    pick(fixture, second);
    expect(emitted.at(-1)).toEqual([second]);
  });

  it('rechaza un tipo no permitido con error accesible y sin emitirlo', () => {
    const { fixture, emitted, root } = setup();
    pick(fixture, makeFile('notas.docx', 'application/msword'));
    expect(emitted).toEqual([]);
    expect(items(root)).toHaveLength(0);
    expect(alertsOf(root)).toHaveLength(1);
    expect(fileInput(root).getAttribute('aria-invalid')).toBe('true');
    expect(fileInput(root).getAttribute('aria-describedby')).toContain(alertsOf(root)[0]!.id);
  });

  it('acepta por extensión cuando accept las usa', () => {
    const { fixture, emitted } = setup({ accept: '.pdf' });
    const file = makeFile('CERT.PDF', '');
    pick(fixture, file);
    expect(emitted).toEqual([[file]]);
  });

  it('rechaza un archivo que supera maxSizeMb', () => {
    const { fixture, emitted, root } = setup({ maxSizeMb: 50 });
    pick(fixture, makeFile('grande.pdf', 'application/pdf', 50 * MB + 1));
    expect(emitted).toEqual([]);
    expect(alertsOf(root)).toHaveLength(1);
  });

  it('quitar el archivo emite la lista vacía y devuelve el foco al selector', () => {
    const { fixture, emitted, root } = setup();
    document.body.appendChild(root);
    pick(fixture, makeFile('cert.pdf', 'application/pdf'));
    root.querySelector<HTMLButtonElement>('[data-testid="file-upload-remove"]')!.click();
    fixture.detectChanges();
    expect(emitted.at(-1)).toEqual([]);
    expect(items(root)).toHaveLength(0);
    expect(document.activeElement).toBe(fileInput(root));
    root.remove();
  });

  it('acepta archivos soltados en la zona de arrastre', () => {
    const { fixture, emitted, root } = setup();
    const file = makeFile('cert.png', 'image/png');
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [file] } });
    root.querySelector('[data-testid="file-upload-dropzone"]')!.dispatchEvent(drop);
    fixture.detectChanges();
    expect(drop.defaultPrevented).toBe(true);
    expect(emitted).toEqual([[file]]);
  });

  it('muestra el error que indica el padre de forma accesible', () => {
    const { root } = setup({ errorMessage: 'Falta el certificado' });
    const alerts = alertsOf(root);
    expect(alerts).toHaveLength(1);
    expect(fileInput(root).getAttribute('aria-invalid')).toBe('true');
    expect(fileInput(root).getAttribute('aria-describedby')).toContain(alerts[0]!.id);
  });

  it('deshabilitado no acepta archivos soltados', () => {
    const { fixture, emitted, root } = setup({ disabled: true });
    expect(fileInput(root).disabled).toBe(true);
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', { value: { files: [makeFile('a.pdf', 'application/pdf')] } });
    root.querySelector('[data-testid="file-upload-dropzone"]')!.dispatchEvent(drop);
    fixture.detectChanges();
    expect(emitted).toEqual([]);
  });
});
