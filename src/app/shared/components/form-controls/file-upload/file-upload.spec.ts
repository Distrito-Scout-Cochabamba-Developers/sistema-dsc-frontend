import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FileUpload } from './file-upload';

const MB = 1024 * 1024;

function makeFile(name: string, type: string, sizeBytes = 1000): File {
  const file = new File(['x'], name, { type });
  Object.defineProperty(file, 'size', { value: sizeBytes });
  return file;
}

function setup(inputs: Record<string, unknown> = {}) {
  const fixture = TestBed.createComponent(FileUpload);
  fixture.componentRef.setInput('inputId', 'cert');
  fixture.componentRef.setInput('label', 'Certificado');
  fixture.componentRef.setInput('maxSizeMb', 50);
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

function pick(fixture: ComponentFixture<FileUpload>, ...files: File[]): void {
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

describe('FileUpload', () => {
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

  it.each([
    ['tipo no permitido', makeFile('notas.docx', 'application/msword')],
    ['tamaño excedido', makeFile('grande.pdf', 'application/pdf', 50 * MB + 1)],
  ])('un rechazo por %s conserva la selección válida', (_reason, rejected) => {
    const { fixture, emitted, root } = setup();
    const valid = makeFile('cert.pdf', 'application/pdf');
    pick(fixture, valid);
    pick(fixture, rejected);
    expect(emitted).toEqual([[valid]]);
    expect(items(root)).toHaveLength(1);
    expect(items(root)[0]!.textContent).toContain('cert.pdf');
    expect(alertsOf(root)).toHaveLength(1);
  });

  it('elegir un archivo válido después de un rechazo retira el error', () => {
    const { fixture, root } = setup();
    pick(fixture, makeFile('notas.docx', 'application/msword'));
    pick(fixture, makeFile('cert.pdf', 'application/pdf'));
    expect(alertsOf(root)).toHaveLength(0);
    expect(fileInput(root).getAttribute('aria-invalid')).toBeNull();
  });

  it('acepta un archivo de exactamente maxSizeMb', () => {
    const { fixture, emitted } = setup({ maxSizeMb: 50 });
    const file = makeFile('justo.pdf', 'application/pdf', 50 * MB);
    pick(fixture, file);
    expect(emitted).toEqual([[file]]);
  });

  it('con varios archivos emite la lista vigente al agregar y al quitar uno', () => {
    const { fixture, emitted, root } = setup({ multiple: true });
    const a = makeFile('a.pdf', 'application/pdf');
    const b = makeFile('b.png', 'image/png');
    const c = makeFile('c.jpg', 'image/jpeg');
    pick(fixture, a, b);
    pick(fixture, c);
    items(root)[1]!.querySelector<HTMLButtonElement>('[data-testid="file-upload-remove"]')!.click();
    fixture.detectChanges();
    expect(fileInput(root).multiple).toBe(true);
    expect(emitted).toEqual([[a, b], [a, b, c], [a, c]]);
    expect(items(root)).toHaveLength(2);
  });

  it('el selector y cada botón de quitar se alcanzan con teclado y tienen nombre propio', () => {
    const { fixture, root } = setup({ multiple: true });
    pick(fixture, makeFile('a.pdf', 'application/pdf'), makeFile('b.png', 'image/png'));
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('button[data-testid="file-upload-remove"]'),
    );
    expect([fileInput(root), ...buttons].map((control) => control.tabIndex)).toEqual([0, 0, 0]);
    expect(buttons[0]!.getAttribute('aria-label')).toContain('a.pdf');
    expect(buttons[1]!.getAttribute('aria-label')).toContain('b.png');
  });

  it('con un comodín en accept, ni la ayuda ni el error muestran el asterisco', () => {
    const { fixture, root } = setup({ accept: '.pdf,image/*' });
    const hint = root.querySelector('#cert-hint')!.textContent!;
    expect(hint).toContain('PDF');
    expect(hint).not.toContain('*');

    pick(fixture, makeFile('nota.txt', 'text/plain'));

    const error = alertsOf(root)[0]!.textContent!;
    expect(error).toContain('PDF');
    expect(error).not.toContain('*');
  });
});
